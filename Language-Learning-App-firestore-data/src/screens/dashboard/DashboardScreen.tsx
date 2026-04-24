// Dashboard Screen - Main home screen

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getLearningPlanRoadmap, type LearningPlanRoadmapNode } from '../../core/api';
import { useAuth } from '../../core/providers';
import { colors, spacing, typography } from '../../theme';
import type { MainTabParamList, HomeStackParamList } from '../../types/navigation.types';

type DashboardNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList, 'Dashboard'>,
  BottomTabNavigationProp<MainTabParamList>
>;

export function DashboardScreen() {
  const navigation = useNavigation<DashboardNavProp>();
  const { user, signOut } = useAuth();
  const [roadmapNodes, setRoadmapNodes] = useState<LearningPlanRoadmapNode[]>([]);
  const [isRoadmapLoading, setIsRoadmapLoading] = useState(true);

  const openCamera = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.navigate('Camera' as never);
      return;
    }
    navigation.dispatch(DrawerActions.openDrawer());
  };

  useEffect(() => {
    const loadRoadmapPreview = async () => {
      setIsRoadmapLoading(true);
      try {
        const nodes = await getLearningPlanRoadmap();
        setRoadmapNodes(nodes);
      } catch {
        setRoadmapNodes([]);
      } finally {
        setIsRoadmapLoading(false);
      }
    };

    loadRoadmapPreview();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back!</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
          <TouchableOpacity onPress={signOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>XP</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>1</Text>
            <Text style={styles.statLabel}>Level</Text>
          </View>
        </View>

        {/* Camera Hint */}
        <TouchableOpacity style={styles.cameraHint} onPress={openCamera}>
          <Text style={styles.cameraHintIcon}>📷</Text>
          <View style={styles.cameraHintText}>
            <Text style={styles.cameraHintTitle}>Learn from the world</Text>
            <Text style={styles.cameraHintSubtitle}>
              Swipe right or tap here to capture text or objects
            </Text>
          </View>
        </TouchableOpacity>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Continue Learning</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AlphabetFlashcards')}
        >
          <Text style={styles.actionIcon}>🔤</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Alphabet Flashcards</Text>
            <Text style={styles.actionSubtitle}>Practice letters</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Flashcards', { levelId: '1' })}
        >
          <Text style={styles.actionIcon}>📚</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Flashcards</Text>
            <Text style={styles.actionSubtitle}>Review vocabulary</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => (navigation as any).navigate('LearnTab')}
        >
          <Text style={styles.actionIcon}>📝</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Quiz</Text>
            <Text style={styles.actionSubtitle}>Test your knowledge</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => (navigation as any).navigate('ReviewTab')}
        >
          <Text style={styles.actionIcon}>🔄</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Review Queue</Text>
            <Text style={styles.actionSubtitle}>0 items due</Text>
          </View>
        </TouchableOpacity>

        {/* Roadmap Preview */}
        <Text style={styles.sectionTitle}>Your Roadmap</Text>
        <TouchableOpacity
          style={styles.roadmapCard}
          onPress={() => navigation.navigate('LearningPlanRoadmap')}
        >
          {isRoadmapLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            roadmapNodes.map((node, index) => (
              <View key={node.id}>
                <View style={styles.roadmapItem}>
                  <View
                    style={[
                      styles.roadmapDot,
                      !node.locked && styles.roadmapDotUnlocked,
                    ]}
                  />
                  <Text
                    style={[
                      styles.roadmapText,
                      node.locked && styles.roadmapTextLocked,
                    ]}
                  >
                    {node.title}
                  </Text>
                </View>
                {index < roadmapNodes.length - 1 ? <View style={styles.roadmapLine} /> : null}
              </View>
            ))
          )}
          <Text style={styles.roadmapHint}>Tap to open roadmap content</Text>
        </TouchableOpacity>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  greeting: {
    ...typography.h2,
  },
  email: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  signOutButton: {
    padding: spacing.sm,
  },
  signOutText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h2,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
  },
  cameraHint: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  cameraHintIcon: {
    fontSize: 32,
    marginRight: spacing.md,
  },
  cameraHintText: {
    flex: 1,
  },
  cameraHintTitle: {
    ...typography.bodySemibold,
    color: colors.white,
  },
  cameraHintSubtitle: {
    ...typography.bodySmall,
    color: colors.white,
    opacity: 0.9,
  },
  sectionTitle: {
    ...typography.h4,
    marginBottom: spacing.md,
  },
  actionCard: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    ...typography.bodySemibold,
  },
  actionSubtitle: {
    ...typography.caption,
  },
  roadmapCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: spacing.lg,
  },
  roadmapItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roadmapDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.gray300,
    marginRight: spacing.md,
  },
  roadmapDotUnlocked: {
    backgroundColor: colors.success,
  },
  roadmapLine: {
    width: 2,
    height: 20,
    backgroundColor: colors.gray300,
    marginLeft: 7,
    marginVertical: 4,
  },
  roadmapText: {
    ...typography.body,
  },
  roadmapTextLocked: {
    color: colors.textTertiary,
  },
  roadmapHint: {
    ...typography.caption,
    marginTop: spacing.sm,
    color: colors.textSecondary,
  },
});
