import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, typography } from '../../../theme';

export const ROADMAP_NODE_CARD_WIDTH = 220;
export const ROADMAP_NODE_CARD_HEIGHT = 128;

interface RoadmapNodeCardProps {
  title: string;
  mastery: number;
  locked: boolean;
  kind: string;
  onPress: () => void;
}

export function RoadmapNodeCard({
  title,
  mastery,
  locked,
  kind,
  onPress,
}: RoadmapNodeCardProps) {
  const masteryPercent = Math.round(Math.max(0, Math.min(1, mastery)) * 100);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={locked}
      onPress={onPress}
      style={[styles.card, locked && styles.cardLocked]}
    >
      <View style={styles.header}>
        <View style={[styles.kindChip, locked && styles.kindChipLocked]}>
          <Text style={[styles.kindText, locked && styles.kindTextLocked]}>
            {kind.toUpperCase()}
          </Text>
        </View>
        {locked && <Text style={styles.lockIcon}>🔒</Text>}
      </View>

      <Text style={[styles.title, locked && styles.titleLocked]} numberOfLines={2}>
        {title}
      </Text>

      <Text style={[styles.mastery, locked && styles.masteryLocked]}>
        Mastery: {masteryPercent}%
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: ROADMAP_NODE_CARD_WIDTH,
    height: ROADMAP_NODE_CARD_HEIGHT,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    justifyContent: 'space-between',
  },
  cardLocked: {
    backgroundColor: colors.gray100,
    borderColor: colors.gray300,
    shadowOpacity: 0.03,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kindChip: {
    backgroundColor: '#EEF2FF',
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  kindChipLocked: {
    backgroundColor: colors.gray200,
  },
  kindText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  kindTextLocked: {
    color: colors.textTertiary,
  },
  lockIcon: {
    fontSize: 16,
  },
  title: {
    ...typography.bodySemibold,
    color: colors.text,
  },
  titleLocked: {
    color: colors.textSecondary,
  },
  mastery: {
    ...typography.bodySmall,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  masteryLocked: {
    color: colors.textSecondary,
  },
});
