import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  getLearningPlanRoadmap,
  postLearningPlanAttempt,
  type LearningPlanRoadmapNode,
  type LearningPlanRoadmapResponse,
} from '../../core/api';
import { colors, spacing, typography } from '../../theme';
import {
  RoadmapNodeCard,
  ROADMAP_NODE_CARD_HEIGHT,
  ROADMAP_NODE_CARD_WIDTH,
} from '../../features/learningPlan/components/RoadmapNodeCard';

const UNLOCK_MASTERY_THRESHOLD = 0.8;
const windowWidth = Dimensions.get('window').width;

type ConnectorSegment = {
  key: string;
  left: number;
  top: number;
  width: number;
  height: number;
  unlocked: boolean;
};

export function LearningPlanRoadmapScreen() {
  const [roadmapResponse, setRoadmapResponse] = useState<LearningPlanRoadmapResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmittingAttempt, setIsSubmittingAttempt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const loadRoadmap = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await getLearningPlanRoadmap();
      setRoadmapResponse(response);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roadmap.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRoadmap();
  }, [loadRoadmap]);

  const nodes = roadmapResponse?.roadmap.nodes ?? [];
  const progressMap = roadmapResponse?.progressMap ?? {};

  const getMastery = useCallback(
    (nodeId: string) => progressMap[nodeId]?.mastery ?? 0,
    [progressMap]
  );

  const isNodeUnlocked = useCallback(
    (node: LearningPlanRoadmapNode) => {
      if (node.prerequisites.length === 0) {
        return true;
      }
      return node.prerequisites.every(
        (prerequisiteId) => getMastery(prerequisiteId) >= UNLOCK_MASTERY_THRESHOLD
      );
    },
    [getMastery]
  );

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );
  const selectedProgress = selectedNode ? progressMap[selectedNode.id] : undefined;
  const selectedMastery = selectedNode ? getMastery(selectedNode.id) : 0;

  const canvasWidth = useMemo(() => {
    const maxX = nodes.reduce((max, node) => Math.max(max, node.position.x), 0);
    return Math.max(windowWidth - spacing.lg * 2, maxX + ROADMAP_NODE_CARD_WIDTH + spacing.xl);
  }, [nodes]);

  const canvasHeight = useMemo(() => {
    const maxY = nodes.reduce((max, node) => Math.max(max, node.position.y), 0);
    return Math.max(420, maxY + ROADMAP_NODE_CARD_HEIGHT + spacing.xxl);
  }, [nodes]);

  const connectorSegments = useMemo(() => {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const segments: ConnectorSegment[] = [];

    nodes.forEach((node) => {
      node.prerequisites.forEach((prerequisiteId, index) => {
        const prerequisiteNode = byId.get(prerequisiteId);
        if (!prerequisiteNode) {
          return;
        }

        const startX = prerequisiteNode.position.x + ROADMAP_NODE_CARD_WIDTH / 2;
        const startY = prerequisiteNode.position.y + ROADMAP_NODE_CARD_HEIGHT;
        const endX = node.position.x + ROADMAP_NODE_CARD_WIDTH / 2;
        const endY = node.position.y;
        const unlocked = isNodeUnlocked(node);

        if (Math.abs(startX - endX) < 1) {
          segments.push({
            key: `${node.id}-${prerequisiteId}-${index}-single`,
            left: startX - 1,
            top: Math.min(startY, endY),
            width: 2,
            height: Math.max(2, Math.abs(endY - startY)),
            unlocked,
          });
          return;
        }

        const midY = startY + (endY - startY) / 2;
        segments.push({
          key: `${node.id}-${prerequisiteId}-${index}-a`,
          left: startX - 1,
          top: Math.min(startY, midY),
          width: 2,
          height: Math.max(2, Math.abs(midY - startY)),
          unlocked,
        });
        segments.push({
          key: `${node.id}-${prerequisiteId}-${index}-b`,
          left: Math.min(startX, endX),
          top: midY - 1,
          width: Math.max(2, Math.abs(endX - startX)),
          height: 2,
          unlocked,
        });
        segments.push({
          key: `${node.id}-${prerequisiteId}-${index}-c`,
          left: endX - 1,
          top: Math.min(midY, endY),
          width: 2,
          height: Math.max(2, Math.abs(endY - midY)),
          unlocked,
        });
      });
    });

    return segments;
  }, [isNodeUnlocked, nodes]);

  const closeModal = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const handleNodePress = useCallback(
    (node: LearningPlanRoadmapNode) => {
      if (!isNodeUnlocked(node)) {
        return;
      }
      setSelectedNodeId(node.id);
    },
    [isNodeUnlocked]
  );

  const handleSimulateCorrectAttempt = useCallback(async () => {
    if (!selectedNode) {
      return;
    }

    setIsSubmittingAttempt(true);
    try {
      const planId =
        roadmapResponse?.plan && typeof roadmapResponse.plan.id === 'string'
          ? roadmapResponse.plan.id
          : undefined;

      await postLearningPlanAttempt({
        nodeId: selectedNode.id,
        correct: true,
        planId,
      });
      await loadRoadmap(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attempt.');
    } finally {
      setIsSubmittingAttempt(false);
    }
  }, [loadRoadmap, roadmapResponse?.plan, selectedNode]);

  if (isLoading && !roadmapResponse) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Learning Roadmap</Text>
          <Text style={styles.subtitle}>Complete prerequisites to unlock next nodes.</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => void loadRoadmap(false)}
          disabled={isRefreshing || isLoading}
        >
          <Text style={styles.refreshButtonText}>
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false}>
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width: canvasWidth, height: canvasHeight }}
        >
          <View style={[styles.canvas, { width: canvasWidth, height: canvasHeight }]}>
            {connectorSegments.map((segment) => (
              <View
                key={segment.key}
                style={[
                  styles.connector,
                  {
                    left: segment.left,
                    top: segment.top,
                    width: segment.width,
                    height: segment.height,
                    backgroundColor: segment.unlocked ? colors.primaryLight : colors.gray300,
                  },
                ]}
              />
            ))}

            {nodes.map((node) => {
              const mastery = getMastery(node.id);
              const locked = !isNodeUnlocked(node);

              return (
                <View
                  key={node.id}
                  style={[
                    styles.nodePosition,
                    {
                      left: node.position.x,
                      top: node.position.y,
                    },
                  ]}
                >
                  <RoadmapNodeCard
                    title={node.title}
                    mastery={mastery}
                    kind={node.kind}
                    locked={locked}
                    onPress={() => handleNodePress(node)}
                  />
                </View>
              );
            })}

            {nodes.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No roadmap nodes available yet.</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </ScrollView>

      <Modal visible={!!selectedNode} transparent animationType="fade" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={styles.modalBackdropCloseArea} onPress={closeModal} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{selectedNode?.title}</Text>
            <Text style={styles.modalStat}>Mastery: {Math.round(selectedMastery * 100)}%</Text>
            <Text style={styles.modalStat}>Attempts: {selectedProgress?.attempts ?? 0}</Text>
            <Text style={styles.modalStat}>Correct: {selectedProgress?.correct ?? 0}</Text>
            <Text style={styles.modalStat}>Wrong: {selectedProgress?.wrong ?? 0}</Text>

            <TouchableOpacity
              style={[
                styles.simulateButton,
                isSubmittingAttempt && styles.simulateButtonDisabled,
              ]}
              onPress={() => void handleSimulateCorrectAttempt()}
              disabled={isSubmittingAttempt}
            >
              <Text style={styles.simulateButtonText}>
                {isSubmittingAttempt ? 'Submitting...' : 'Simulate Correct Attempt'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeButton} onPress={closeModal}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  title: {
    ...typography.h3,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  refreshButton: {
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  refreshButtonText: {
    ...typography.bodySmall,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  errorBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 10,
    padding: spacing.sm,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  canvas: {
    position: 'relative',
    paddingBottom: spacing.xxl,
  },
  connector: {
    position: 'absolute',
    borderRadius: 1,
  },
  nodePosition: {
    position: 'absolute',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  modalBackdropCloseArea: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    ...typography.h4,
    marginBottom: spacing.sm,
  },
  modalStat: {
    ...typography.body,
    marginBottom: spacing.xs,
  },
  simulateButton: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  simulateButtonDisabled: {
    opacity: 0.6,
  },
  simulateButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  closeButton: {
    marginTop: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  closeButtonText: {
    ...typography.button,
    color: colors.textSecondary,
  },
});
