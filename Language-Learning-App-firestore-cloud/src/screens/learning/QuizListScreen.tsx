import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { colors, spacing, typography } from '../../theme';
import type { LearnStackParamList } from '../../types/navigation.types';

type QuizListNavigationProp = NativeStackNavigationProp<LearnStackParamList, 'QuizList'>;

type QuizListItem = {
  id: string;
  title: string;
  description: string;
  questionCount: number;
  levelId: string;
};

const MOCK_QUIZZES: QuizListItem[] = [
  {
    id: 'quiz-basics-1',
    title: 'Basics Quiz',
    description: 'Greetings, simple phrases, and common words.',
    questionCount: 10,
    levelId: '1',
  },
  {
    id: 'quiz-basics-2',
    title: 'Everyday Words Quiz',
    description: 'Food, places, and daily conversation vocabulary.',
    questionCount: 12,
    levelId: '1',
  },
  {
    id: 'quiz-phrases-1',
    title: 'Phrases Quiz',
    description: 'Short sentence comprehension and meaning checks.',
    questionCount: 15,
    levelId: '2',
  },
];

export function QuizListScreen() {
  const navigation = useNavigation<QuizListNavigationProp>();

  const openQuiz = (quiz: QuizListItem) => {
    navigation.navigate('Quiz', {
      quizId: quiz.id,
      levelId: quiz.levelId,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Quizzes</Text>
        <Text style={styles.subtitle}>Choose a quiz to start practicing.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {MOCK_QUIZZES.map((quiz) => (
          <TouchableOpacity
            key={quiz.id}
            style={styles.quizCard}
            activeOpacity={0.9}
            onPress={() => openQuiz(quiz)}
          >
            <View style={styles.quizCardHeader}>
              <Text style={styles.quizTitle}>{quiz.title}</Text>
              <Text style={styles.quizMeta}>{quiz.questionCount} questions</Text>
            </View>
            <Text style={styles.quizDescription}>{quiz.description}</Text>
            <View style={styles.startRow}>
              <View style={styles.levelPill}>
                <Text style={styles.levelPillText}>Level {quiz.levelId}</Text>
              </View>
              <View style={styles.startButton}>
                <Text style={styles.startButtonText}>Start</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  quizCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  quizCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  quizTitle: {
    ...typography.bodySemibold,
    flex: 1,
  },
  quizMeta: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  quizDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  startRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelPill: {
    backgroundColor: colors.gray100,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  levelPillText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  startButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
});
