import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { trackEvent } from '@/features/monitoring/monitoring';
import { quizResultMessage, quizScore, quizStars, useQuizStore } from '@/features/quiz/quiz-store';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export function QuizResultScreen() {
  const answers = useQuizStore((state) => state.answers);
  const start = useQuizStore((state) => state.start);
  const order = useQuizStore((state) => state.order);
  const points = useQuizStore((state) => state.points);
  const best = useQuizStore((state) => state.best);
  const total = order.length;

  const score = quizScore(answers);
  const message = quizResultMessage(score, total);
  const good = message === quizResultMessage(total, total);
  const stars = quizStars(score, total);

  useEffect(() => {
    trackEvent('quiz_finished', { score, total });
  }, [score, total]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <View accessibilityLabel={`${stars} étoiles sur 3`} accessible style={styles.stars}>
          {[0, 1, 2].map((position) => (
            <View key={position} style={[styles.star, position < stars ? styles.starOn : null]} />
          ))}
        </View>
        <Text style={styles.score}>{`${score} / ${total}`}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {message}
        </Text>
        <Text style={styles.detail}>
          {good
            ? 'Bonne route, et soyez prudent.'
            : "Recommencez quand vous voulez, c'est gratuit."}
        </Text>
        <View style={styles.tiles}>
          <View style={styles.tile}>
            <Text style={styles.tileValue}>{`${points}`}</Text>
            <Text style={styles.tileLabel}>points</Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tileValue}>{`${best}/${total}`}</Text>
            <Text style={styles.tileLabel}>meilleur score</Text>
          </View>
        </View>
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
  stars: { flexDirection: 'row', gap: spacing.sm },
  star: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.border },
  starOn: { backgroundColor: colors.primary },
  tiles: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  tile: {
    minWidth: 120,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
  },
  tileValue: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  tileLabel: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    color: colors.textSecondary,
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
