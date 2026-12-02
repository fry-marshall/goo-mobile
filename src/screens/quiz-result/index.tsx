import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { QUIZ_QUESTIONS } from '@/features/quiz/questions';
import { quizResultMessage, quizScore, useQuizStore } from '@/features/quiz/quiz-store';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export function QuizResultScreen() {
  const answers = useQuizStore((state) => state.answers);
  const start = useQuizStore((state) => state.start);
  const total = QUIZ_QUESTIONS.length;
  const score = quizScore(answers);
  const message = quizResultMessage(score, total);
  const good = message === quizResultMessage(total, total);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <Text style={styles.score}>{`${score} / ${total}`}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {message}
        </Text>
        <Text style={styles.detail}>
          {good
            ? 'Bonne route, et soyez prudent.'
            : "Recommencez quand vous voulez, c'est gratuit."}
        </Text>
      </View>
      <View style={styles.footer}>
        <Button
          label="Recommencer"
          onPress={() => {
            start();
            router.replace('/quiz/questions');
          }}
        />
        <Button label="Retour à l'accueil" variant="ghost" onPress={() => router.dismissTo('/')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  score: {
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    fontWeight: '700',
    color: colors.text,
  },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  detail: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl, gap: spacing.sm },
});
