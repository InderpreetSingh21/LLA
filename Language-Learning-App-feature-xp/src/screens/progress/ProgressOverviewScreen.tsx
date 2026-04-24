import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useLearningPlanRoadmapData, useProgressSummary } from '../../core/hooks/useProgressData';
import { useAuth } from '../../core/providers';
import { colors, spacing, typography } from '../../theme';

const ROADMAP_UNLOCK_THRESHOLD = 0.8;

function getDisplayInitial(firstName: string, email?: string | null): string {
  if (firstName.trim()) {
    return firstName.trim().charAt(0).toUpperCase();
  }

  if (email) {
    return email.charAt(0).toUpperCase();
  }

  return 'U';
}

function getCurrentLevel(nodes: Array<{ mastery: number }>): number {
  if (nodes.length === 0) {
    return 1;
  }

  const completedCount = nodes.filter((node) => node.mastery >= ROADMAP_UNLOCK_THRESHOLD).length;
  return Math.min(nodes.length, completedCount + 1);
}

function formatXp(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function formatDuration(timeSpentMs: number): string {
  const totalMinutes = Math.max(0, Math.round(timeSpentMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export function ProgressOverviewScreen() {
  const { user, signOut } = useAuth();
  const {
    data: progressSummary,
    isLoading: isSummaryLoading,
    isFetching: isSummaryFetching,
    error: summaryError,
    refetch: refetchSummary,
  } = useProgressSummary();
  const {
    data: roadmapNodes = [],
    isLoading: isRoadmapLoading,
    isFetching: isRoadmapFetching,
    error: roadmapError,
    refetch: refetchRoadmap,
  } = useLearningPlanRoadmapData();

  useFocusEffect(
    React.useCallback(() => {
      void refetchSummary();
      void refetchRoadmap();
    }, [refetchRoadmap, refetchSummary])
  );

  const isInitialLoading =
    (!progressSummary && isSummaryLoading) || (roadmapNodes.length === 0 && isRoadmapLoading);
  const level = getCurrentLevel(roadmapNodes);
  const email = progressSummary?.user.email || user?.email;
  const firstName = progressSummary?.user.firstName || '';
  const lastName = progressSummary?.user.lastName || '';
  const displayName = `${firstName} ${lastName}`.trim() || email || 'Learner';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Progress</Text>
          {(isSummaryFetching || isRoadmapFetching) && progressSummary ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : null}
        </View>

        {summaryError || roadmapError ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {summaryError instanceof Error
                ? summaryError.message
                : roadmapError instanceof Error
                  ? roadmapError.message
                  : 'Unable to refresh progress right now.'}
            </Text>
          </View>
        ) : null}

        {isInitialLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Loading your progress...</Text>
          </View>
        ) : null}

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getDisplayInitial(firstName, email)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileLevel}>
              Level {level} learner - {roadmapNodes.filter((node) => node.mastery >= ROADMAP_UNLOCK_THRESHOLD).length}
              /{Math.max(roadmapNodes.length, 1)} roadmap goals completed
            </Text>
          </View>
        </View>

        <View style={styles.mainStats}>
          <View style={styles.mainStatCard}>
            <Text style={styles.mainStatValue}>{formatXp(progressSummary?.user.stats.totalXp ?? 0)}</Text>
            <Text style={styles.mainStatLabel}>Total XP</Text>
          </View>
          <View style={styles.mainStatCard}>
            <Text style={styles.mainStatValue}>{progressSummary?.user.stats.streak ?? 0}</Text>
            <Text style={styles.mainStatLabel}>Day Streak</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Statistics</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statItemValue}>{progressSummary?.wordsLearned ?? 0}</Text>
            <Text style={styles.statItemLabel}>Words Learned</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statItemValue}>{progressSummary?.quizzesTaken ?? 0}</Text>
            <Text style={styles.statItemLabel}>Quizzes Taken</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statItemValue}>{(progressSummary?.accuracy ?? 0).toFixed(1)}%</Text>
            <Text style={styles.statItemLabel}>Accuracy</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statItemValue}>{formatDuration(progressSummary?.timeSpentMs ?? 0)}</Text>
            <Text style={styles.statItemLabel}>Time Spent</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Level Progress</Text>
        {roadmapNodes.map((levelNode) => {
          const progress = Math.round(levelNode.mastery * 100);
          const status =
            levelNode.locked ? 'locked' : levelNode.mastery >= ROADMAP_UNLOCK_THRESHOLD ? 'completed' : 'in_progress';

          return (
            <View key={levelNode.id} style={styles.levelCard}>
              <View style={styles.levelHeader}>
                <Text style={styles.levelName}>{levelNode.title}</Text>
                <Text
                  style={[
                    styles.levelStatus,
                    status === 'completed' && styles.levelStatusCompleted,
                    status === 'locked' && styles.levelStatusLocked,
                  ]}
                >
                  {status === 'completed'
                    ? 'Completed'
                    : status === 'locked'
                      ? 'Locked'
                      : `${progress}%`}
                </Text>
              </View>
              <View style={styles.levelProgressBar}>
                <View
                  style={[
                    styles.levelProgressFill,
                    { width: `${progress}%` },
                    status === 'completed' && styles.levelProgressCompleted,
                    status === 'locked' && styles.levelProgressLocked,
                  ]}
                />
              </View>
            </View>
          );
        })}

        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.settingsButton} onPress={signOut}>
            <Text style={styles.settingsButtonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h2,
  },
  banner: {
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerText: {
    ...typography.caption,
    color: colors.error,
    textAlign: 'center',
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.backgroundSecondary,
  },
  loadingText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...typography.bodySemibold,
    marginBottom: spacing.xs,
  },
  profileLevel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  mainStats: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  mainStatCard: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
  },
  mainStatValue: {
    ...typography.h1,
    color: colors.textInverse,
  },
  mainStatLabel: {
    ...typography.bodySmall,
    color: colors.textInverse,
    opacity: 0.9,
  },
  sectionTitle: {
    ...typography.h4,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statItem: {
    width: '47%',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: spacing.md,
  },
  statItemValue: {
    ...typography.h3,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statItemLabel: {
    ...typography.caption,
  },
  levelCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  levelName: {
    ...typography.bodySemibold,
    flex: 1,
  },
  levelStatus: {
    ...typography.caption,
    color: colors.primary,
  },
  levelStatusCompleted: {
    color: colors.success,
  },
  levelStatusLocked: {
    color: colors.textTertiary,
  },
  levelProgressBar: {
    height: 8,
    backgroundColor: colors.gray200,
    borderRadius: 4,
    overflow: 'hidden',
  },
  levelProgressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  levelProgressCompleted: {
    backgroundColor: colors.success,
  },
  levelProgressLocked: {
    backgroundColor: colors.gray300,
  },
  settingsSection: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  settingsButton: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  settingsButtonText: {
    ...typography.button,
    color: colors.error,
  },
});
