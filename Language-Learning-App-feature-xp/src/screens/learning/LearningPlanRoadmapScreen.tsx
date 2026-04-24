import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import {
  getLearningPlanNodeContent,
  getLearningPlanRoadmap,
  postLearningPlanAttempt,
  type AlphabetNodeContent,
  type LearningPlanNodeContent,
  type LearningPlanRoadmapNode,
  type PhrasesSentencesNodeContent,
  type WordsNodeContent,
} from '../../core/api';
import { useAuth, queryKeys } from '../../core/providers';
import { colors, spacing, typography } from '../../theme';
import type { HomeStackParamList } from '../../types/navigation.types';

const UNLOCK_THRESHOLD = 0.8;

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function isAlphabetContent(content: LearningPlanNodeContent): content is AlphabetNodeContent {
  return content.kind === 'alphabet' && Array.isArray(content.items);
}

function isWordsContent(content: LearningPlanNodeContent): content is WordsNodeContent {
  return content.kind === 'words' && Array.isArray(content.items);
}

function isPhrasesSentencesContent(
  content: LearningPlanNodeContent
): content is PhrasesSentencesNodeContent {
  return content.kind === 'phrases_sentences' && Array.isArray(content.items);
}

export function LearningPlanRoadmapScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList, 'LearningPlanRoadmap'>>();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [nodes, setNodes] = useState<LearningPlanRoadmapNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedNode, setSelectedNode] = useState<LearningPlanRoadmapNode | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [nodeContent, setNodeContent] = useState<LearningPlanNodeContent | null>(null);
  const [isContentLoading, setIsContentLoading] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [isSimulatingAttempt, setIsSimulatingAttempt] = useState(false);

  const syncRoadmapNodes = (
    roadmapNodes: LearningPlanRoadmapNode[],
    selectedNodeId?: string | null
  ) => {
    setNodes(roadmapNodes);
    if (selectedNodeId) {
      setSelectedNode(roadmapNodes.find((node) => node.id === selectedNodeId) ?? null);
    }
  };

  const loadRoadmap = async (selectedNodeId?: string | null) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const roadmapNodes = await getLearningPlanRoadmap();
      syncRoadmapNodes(roadmapNodes, selectedNodeId);
    } catch (error) {
      setLoadError(toErrorMessage(error, 'Failed to load roadmap'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, []);

  const handleNodePress = async (node: LearningPlanRoadmapNode) => {
    if (node.locked) {
      return;
    }

    setSelectedNode(node);
    setIsModalVisible(true);
    setNodeContent(null);
    setContentError(null);
    setNotice(null);
    setIsContentLoading(true);

    try {
      const payload = await getLearningPlanNodeContent(node.contentKey);
      setNodeContent(payload.content);
    } catch (error) {
      setContentError(toErrorMessage(error, 'Failed to load learning content'));
    } finally {
      setIsContentLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalVisible(false);
    setSelectedNode(null);
    setNodeContent(null);
    setContentError(null);
  };

  const handleSimulateCorrectAttempt = async () => {
    if (!selectedNode) {
      return;
    }

    setIsSimulatingAttempt(true);
    setContentError(null);

    try {
      const payload = await postLearningPlanAttempt(selectedNode.id, {
        correct: true,
        masteryDelta: 0.2,
      });
      syncRoadmapNodes(payload.nodes, selectedNode.id);
      if (user?.uid) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.roadmap(user.uid) });
      }
      setNotice(
        `${selectedNode.title} mastery is now ${Math.round(payload.mastery * 100)}%.`
      );
    } catch (error) {
      setContentError(toErrorMessage(error, 'Failed to simulate mastery update'));
    } finally {
      setIsSimulatingAttempt(false);
    }
  };

  const renderContentBody = () => {
    if (isContentLoading) {
      return <ActivityIndicator size="small" color={colors.primary} />;
    }

    if (contentError) {
      return <Text style={styles.contentErrorText}>{contentError}</Text>;
    }

    if (!nodeContent) {
      return <Text style={styles.contentEmptyText}>No content available.</Text>;
    }

    if (isAlphabetContent(nodeContent)) {
      return nodeContent.items.map((item, index) => (
        <View key={`${item.letter}-${index}`} style={styles.contentItem}>
          <Text style={styles.contentPrimary}>{item.letter}</Text>
          <Text style={styles.contentSecondary}>{item.example}</Text>
          <Text style={styles.contentTertiary}>{item.note}</Text>
        </View>
      ));
    }

    if (isWordsContent(nodeContent)) {
      return nodeContent.items.map((item, index) => (
        <View key={`${item.term}-${index}`} style={styles.contentItem}>
          <Text style={styles.contentPrimary}>{item.term}</Text>
          <Text style={styles.contentSecondary}>{item.translation}</Text>
        </View>
      ));
    }

    if (isPhrasesSentencesContent(nodeContent)) {
      return nodeContent.items.map((item, index) => (
        <View key={`${item.term}-${index}`} style={styles.contentItem}>
          <Text style={styles.contentPrimary}>{item.term}</Text>
          <Text style={styles.contentSecondary}>{item.translation}</Text>
          {item.type ? <Text style={styles.contentTertiary}>{item.type}</Text> : null}
        </View>
      ));
    }

    return (
      <Text style={styles.contentEmptyText}>
        Unsupported content kind: {nodeContent.kind || 'unknown'}
      </Text>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Learning Roadmap</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : loadError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{loadError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => void loadRoadmap()}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {notice ? (
              <View style={styles.noticeCard}>
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            ) : null}

            <View style={styles.roadmapTrack}>
              {nodes.map((node, index) => {
                const locked = node.locked;
                const mastery = node.mastery || 0;
                const masteryPct = Math.round(mastery * 100);
                const nodeState =
                  mastery >= UNLOCK_THRESHOLD ? 'complete' : locked ? 'locked' : 'unlocked';
                const isLeft = index % 2 === 0;

                const card = (
                  <TouchableOpacity
                    style={[
                      styles.neetNodeCard,
                      locked && styles.neetNodeCardLocked,
                      nodeState === 'complete' && styles.neetNodeCardComplete,
                    ]}
                    onPress={() => handleNodePress(node)}
                    disabled={locked}
                  >
                    <Text style={[styles.neetNodeTitle, locked && styles.neetNodeTitleLocked]}>
                      {node.title}
                    </Text>
                    <View style={styles.neetNodeMetaRow}>
                      <Text style={[styles.neetNodeMetaText, locked && styles.neetNodeMetaTextLocked]}>
                        Mastery {masteryPct}%
                      </Text>
                      <View
                        style={[
                          styles.neetBadge,
                          nodeState === 'locked' && styles.neetBadgeLocked,
                          nodeState === 'unlocked' && styles.neetBadgeReady,
                          nodeState === 'complete' && styles.neetBadgeComplete,
                        ]}
                      >
                        <Text
                          style={[
                            styles.neetBadgeText,
                            nodeState === 'locked' && styles.neetBadgeTextLocked,
                          ]}
                        >
                          {nodeState === 'complete'
                            ? 'Complete'
                            : nodeState === 'locked'
                              ? 'Locked'
                              : 'Ready'}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );

                return (
                  <View key={node.id} style={styles.pathRow}>
                    <View style={styles.sideSlot}>
                      {isLeft ? card : <View style={styles.sideSlotPlaceholder} />}
                    </View>

                    <View style={styles.centerTrackColumn}>
                      {index > 0 ? <View style={styles.centerConnector} /> : <View style={styles.centerConnectorSpacer} />}

                      <TouchableOpacity
                        style={[
                          styles.centerNode,
                          nodeState === 'locked' && styles.centerNodeLocked,
                          nodeState === 'unlocked' && styles.centerNodeReady,
                          nodeState === 'complete' && styles.centerNodeComplete,
                        ]}
                        onPress={() => handleNodePress(node)}
                        disabled={locked}
                      >
                        <Text
                          style={[
                            styles.centerNodeLabel,
                            nodeState === 'locked' && styles.centerNodeLabelLocked,
                            nodeState === 'unlocked' && styles.centerNodeLabelReady,
                          ]}
                        >
                          {nodeState === 'complete' ? 'OK' : `${index + 1}`}
                        </Text>
                      </TouchableOpacity>

                      {index < nodes.length - 1 ? (
                        <View style={styles.centerConnector} />
                      ) : (
                        <View style={styles.centerConnectorSpacer} />
                      )}
                    </View>

                    <View style={styles.sideSlot}>
                      {!isLeft ? card : <View style={styles.sideSlotPlaceholder} />}
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {nodeContent?.title || selectedNode?.title || 'Learning Content'}
            </Text>
            <Text style={styles.modalMetaText}>
              Mastery {Math.round((selectedNode?.mastery || 0) * 100)}%
            </Text>
            <ScrollView style={styles.modalBody}>{renderContentBody()}</ScrollView>
            <TouchableOpacity
              style={[
                styles.simulateButton,
                isSimulatingAttempt && styles.simulateButtonDisabled,
              ]}
              onPress={handleSimulateCorrectAttempt}
              disabled={isSimulatingAttempt}
            >
              <Text style={styles.simulateButtonText}>
                {isSimulatingAttempt ? 'Updating...' : 'Demo: Simulate Correct Attempt'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeButton} onPress={handleCloseModal}>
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: spacing.md,
  },
  backButtonText: {
    ...typography.body,
    color: colors.primary,
  },
  headerTitle: {
    ...typography.h3,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  retryButtonText: {
    ...typography.bodySmall,
    color: colors.textInverse,
    fontWeight: '600',
  },
  noticeCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: spacing.md,
  },
  noticeText: {
    ...typography.bodySmall,
    color: colors.white,
  },
  roadmapTrack: {
    gap: spacing.sm,
  },
  pathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 136,
  },
  sideSlot: {
    flex: 1,
  },
  sideSlotPlaceholder: {
    height: 88,
  },
  centerTrackColumn: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerConnector: {
    width: 4,
    minHeight: 26,
    backgroundColor: colors.gray300,
    borderRadius: 2,
  },
  centerConnectorSpacer: {
    width: 4,
    minHeight: 26,
    opacity: 0,
  },
  centerNode: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    marginVertical: spacing.xs,
  },
  centerNodeLocked: {
    backgroundColor: colors.gray100,
    borderColor: colors.gray300,
  },
  centerNodeReady: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  centerNodeComplete: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  centerNodeLabel: {
    ...typography.bodySemibold,
    color: colors.primary,
  },
  centerNodeLabelLocked: {
    color: colors.textTertiary,
  },
  centerNodeLabelReady: {
    color: colors.white,
  },
  neetNodeCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 88,
    justifyContent: 'center',
  },
  neetNodeCardLocked: {
    opacity: 0.65,
  },
  neetNodeCardComplete: {
    backgroundColor: colors.white,
    borderColor: colors.success,
  },
  neetNodeTitle: {
    ...typography.bodySemibold,
    marginBottom: spacing.xs,
  },
  neetNodeTitleLocked: {
    color: colors.textTertiary,
  },
  neetNodeMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  neetNodeMetaText: {
    ...typography.caption,
  },
  neetNodeMetaTextLocked: {
    color: colors.textTertiary,
  },
  neetBadge: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  neetBadgeLocked: {
    backgroundColor: colors.gray200,
  },
  neetBadgeReady: {
    backgroundColor: colors.primaryLight,
  },
  neetBadgeComplete: {
    backgroundColor: colors.success,
  },
  neetBadgeText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  neetBadgeTextLocked: {
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    maxHeight: '80%',
    padding: spacing.lg,
  },
  modalTitle: {
    ...typography.h4,
  },
  modalMetaText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  modalBody: {
    marginBottom: spacing.md,
  },
  contentItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
  },
  contentPrimary: {
    ...typography.bodySemibold,
  },
  contentSecondary: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  contentTertiary: {
    ...typography.caption,
  },
  contentErrorText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  contentEmptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  closeButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  closeButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  simulateButton: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  simulateButtonDisabled: {
    opacity: 0.7,
  },
  simulateButtonText: {
    ...typography.button,
    color: colors.primary,
  },
});
