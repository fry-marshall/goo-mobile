import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QUIZ_QUESTIONS, type QuizAnswer } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { QuizIllustrationView } from '@/screens/quiz-question/quiz-illustration';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

type AnswerState = 'idle' | 'right' | 'wrong' | 'off';

const ANSWER_VALUES: Partial<Record<AnswerState, string>> = {
  right: 'Bonne réponse',
  wrong: 'Mauvaise réponse',
};

export function QuizQuestionScreen() {
  const order = useQuizStore((state) => state.order);
  const index = useQuizStore((state) => state.index);
  const answers = useQuizStore((state) => state.answers);
  const answer = useQuizStore((state) => state.answer);
  const next = useQuizStore((state) => state.next);

  const total = order.length;
  const question = QUIZ_QUESTIONS.find((item) => item.id === order[index]);
  if (!question) return null;

  const chosenId = answers[question.id];
  const answered = chosenId !== undefined;
  const isLast = index + 1 >= total;
  const chosen = question.answers.find((item) => item.id === chosenId);

  function stateOf(item: QuizAnswer): AnswerState {
    if (!answered) return 'idle';
    if (item.correct) return 'right';
    return item.id === chosenId ? 'wrong' : 'off';
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.body}>
        <BackButton />
        <View style={styles.progress}>
          {order.map((id, position) => (
            <View
              key={id}
              style={[styles.progressStep, position <= index ? styles.progressDone : null]}
            />
          ))}
        </View>
        <Text style={styles.count}>{`Question ${index + 1} sur ${total}`}</Text>
        <QuizIllustrationView illustration={question.illustration} />
        <Text accessibilityRole="header" style={styles.question}>
          {question.question}
        </Text>
        <View style={styles.answers}>
          {question.answers.map((item) => {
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
              {chosen?.correct ? 'Bravo !' : 'Pas tout à fait.'}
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
  count: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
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
