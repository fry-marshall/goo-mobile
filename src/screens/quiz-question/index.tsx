import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QUIZ_QUESTIONS, type QuizAnswer } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { QuizVisualView } from '@/screens/quiz-question/quiz-illustration';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

type AnswerState = 'idle' | 'right' | 'wrong' | 'off';

const ANSWER_VALUES: Partial<Record<AnswerState, string>> = {
  right: 'Bonne réponse',
  wrong: 'Mauvaise réponse',
};

/** The sign jumps on a right answer and shakes on a wrong one (still with « Réduire les animations »). */
function useReaction(questionId: string | undefined, result: 'right' | 'wrong' | null) {
  const [scale] = useState(() => new Animated.Value(1));
  const [shift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!result) return;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      if (result === 'right') {
        Animated.sequence([
          Animated.spring(scale, {
            toValue: 1.15,
            speed: 40,
            bounciness: 12,
            useNativeDriver: true,
          }),
          Animated.spring(scale, { toValue: 1, speed: 20, bounciness: 8, useNativeDriver: true }),
        ]).start();
      } else {
        Animated.sequence(
          [10, -10, 6, -6, 0].map((toValue) =>
            Animated.timing(shift, { toValue, duration: 60, useNativeDriver: true }),
          ),
        ).start();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [questionId, result, scale, shift]);
  return { transform: [{ scale }, { translateX: shift }] };
}

/** The answers in a new order at each game, so the right one is never always at the same place. */
function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

const CHEERS = ['Bravo !', 'Bravo ! Bien vu.', 'Bravo ! Parfait.'];

export function QuizQuestionScreen() {
  const order = useQuizStore((state) => state.order);
  const index = useQuizStore((state) => state.index);
  const answers = useQuizStore((state) => state.answers);
  const answer = useQuizStore((state) => state.answer);
  const next = useQuizStore((state) => state.next);
  const streak = useQuizStore((state) => state.streak);
  const points = useQuizStore((state) => state.points);
  const seriesId = useQuizStore((state) => state.seriesId);

  const total = order.length;
  const question = QUIZ_QUESTIONS.find((item) => item.id === order[index]);
  const chosenId = question ? answers[question.id] : undefined;
  const chosen = question?.answers.find((item) => item.id === chosenId);
  // Drawn again for each question of each game (a new game gives a new order of ids).
  const shownAnswers = useMemo(
    () => shuffled(question?.answers ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new draw per question and game
    [question?.id, order],
  );
  const reaction = useReaction(question?.id, chosen ? (chosen.correct ? 'right' : 'wrong') : null);
  if (!question) return null;

  const answered = chosenId !== undefined;
  const isLast = index + 1 >= total;
  const cheer = CHEERS[index % CHEERS.length] ?? 'Bravo !';

  function stateOf(item: QuizAnswer): AnswerState {
    if (!answered) return 'idle';
    if (item.correct) return 'right';
    return item.id === chosenId ? 'wrong' : 'off';
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <View style={styles.header}>
          <BackButton />
          <View style={styles.headerTexts}>
            <Text style={styles.headerTitle}>{`Série ${seriesId} · Quiz`}</Text>
            <Text style={styles.count}>{`Question ${index + 1} sur ${total}`}</Text>
          </View>
          <View style={styles.score}>
            <Text accessibilityLabel={`${points} points`} style={styles.points}>
              {`${points} pts`}
            </Text>
            {streak >= 2 ? (
              <Text
                accessibilityLabel={`${streak} bonnes réponses d'affilée`}
                style={styles.streak}
              >{`${streak} d'affilée`}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.progress}>
          {order.map((id, position) => (
            <View
              key={id}
              style={[styles.progressStep, position <= index ? styles.progressDone : null]}
            />
          ))}
        </View>
        <Animated.View key={question.id} style={reaction}>
          <QuizVisualView visual={question.visual} />
        </Animated.View>
        <Text accessibilityRole="header" style={styles.question}>
          {question.question}
        </Text>
        <View style={styles.answers}>
          {shownAnswers.map((item) => {
            const state = stateOf(item);
            const value = ANSWER_VALUES[state];
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ disabled: answered, selected: item.id === chosenId }}
                accessibilityValue={value ? { text: value } : undefined}
                disabled={answered}
                onPress={() => answer(question.id, item.id)}
                style={[styles.answer, answerStyles[state]]}
              >
                <Text style={styles.answerLabel}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {answered ? (
          <View
            style={[styles.feedback, chosen?.correct ? styles.feedbackRight : styles.feedbackWrong]}
          >
            <Text style={styles.feedbackTitle}>
              {chosen?.correct
                ? streak >= 3
                  ? `${cheer} ${streak} d'affilée.`
                  : cheer
                : 'Pas tout à fait.'}
            </Text>
            <Text style={styles.feedbackText}>{question.explanation}</Text>
          </View>
        ) : null}
      </ScrollView>
      {answered ? (
        <View style={styles.footer}>
          <Button
            label={isLast ? 'Voir mon résultat' : 'Question suivante'}
            onPress={() => {
              if (isLast) router.replace('/quiz/result');
              else next();
            }}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.xl, gap: spacing.lg },
  progress: { flexDirection: 'row', gap: spacing.xs },
  progressStep: {
    flex: 1,
    height: spacing.xs + spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  progressDone: { backgroundColor: colors.primary },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerTexts: { flex: 1 },
  headerTitle: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text },
  count: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  score: { alignItems: 'flex-end' },
  points: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text },
  streak: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.primaryStrong },
  question: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  answers: { gap: spacing.sm },
  answer: {
    minHeight: spacing.xxxl + spacing.xxl,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  answerLabel: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '600',
    color: colors.text,
  },
  feedback: { borderRadius: radii.lg, padding: spacing.lg, gap: spacing.xs },
  feedbackRight: { backgroundColor: colors.successSoft },
  feedbackWrong: { backgroundColor: colors.dangerSoft },
  feedbackTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  feedbackText: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl },
});

const answerStyles = StyleSheet.create({
  idle: {},
  right: { borderWidth: 2, borderColor: colors.success, backgroundColor: colors.successSoft },
  wrong: { borderWidth: 2, borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  off: { opacity: 0.5 },
});
