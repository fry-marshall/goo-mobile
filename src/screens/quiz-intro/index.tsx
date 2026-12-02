import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { QuizIllustrationView } from '@/screens/quiz-question/quiz-illustration';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export function QuizIntroScreen() {
  const start = useQuizStore((state) => state.start);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <BackButton />
      </View>
      <View style={styles.body}>
        <QuizIllustrationView illustration="stop" />
        <Text accessibilityRole="header" style={styles.title}>
          {'Connaissez-vous bien\nle code de la route ?'}
        </Text>
        <Text style={styles.detail}>
          {`${QUIZ_ROUND} questions tirées parmi ${QUIZ_QUESTIONS.length}, environ 3 minutes.\nDes vrais panneaux, des points et des séries 🔥`}
        </Text>
      </View>
      <View style={styles.footer}>
        <Button
          label="Commencer"
          onPress={() => {
            start();
            router.push('/quiz/questions');
          }}
        />
        <Button label="Plus tard" variant="link" onPress={() => router.dismissTo('/')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  container: { flex: 1, backgroundColor: colors.background },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  detail: {
    fontSize: fontSize.bodyLarge,
    lineHeight: lineHeight.bodyLarge,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl, gap: spacing.sm },
});
