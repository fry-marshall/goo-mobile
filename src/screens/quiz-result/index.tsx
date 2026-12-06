import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { trackEvent } from '@/features/monitoring/monitoring';
import { nextSeriesId, passedCount, useQuizProgressStore } from '@/features/quiz/quiz-progress';
import {
  quizResultTitle,
  quizScore,
  quizStars,
  starsLabel,
  useQuizStore,
} from '@/features/quiz/quiz-store';
import { PASS_SCORE, QUIZ_SERIES, seriesById } from '@/features/quiz/series';
import { Stars } from '@/screens/quiz-series/stars';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';

function openLesson(seriesId: number) {
  router.replace({ pathname: '/quiz/lesson', params: { series: String(seriesId) } });
}

export function QuizResultScreen() {
  const answers = useQuizStore((state) => state.answers);
  const start = useQuizStore((state) => state.start);
  const order = useQuizStore((state) => state.order);
  const points = useQuizStore((state) => state.points);
  const seriesId = useQuizStore((state) => state.seriesId);
  const best = useQuizProgressStore((state) => state.best);
  const record = useQuizProgressStore((state) => state.record);
  const total = order.length;

  const score = quizScore(answers);
  const passed = score >= PASS_SCORE;
  // The best score counts this game as soon as the screen shows, before the store is saved.
  const bestHere = Math.max(best[seriesId] ?? 0, score);
  const bestNow = { ...best, [seriesId]: bestHere };
  const allPassed = passedCount(bestNow) === QUIZ_SERIES.length;
  const title = quizResultTitle(score, total, seriesId, allPassed);
  const stars = quizStars(score, total);
  // After a passed series: the one after it, or after the last one the first not passed yet.
  const nextSeries =
    passed && !allPassed
      ? (seriesById(seriesId + 1) ?? seriesById(nextSeriesId(bestNow) ?? 0))
      : undefined;

  useEffect(() => {
    record(seriesId, score);
    trackEvent('quiz_finished', { score, total, series: seriesId });
  }, [record, seriesId, score, total]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <View accessibilityLabel={starsLabel(stars)} accessible>
          <Stars stars={stars} size={18} />
        </View>
        <Text style={styles.score}>{`${score} / ${total}`}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.detail}>
          {passed
            ? 'Bonne route, et soyez prudent.'
            : "Relisez la leçon, puis réessayez. C'est gratuit."}
        </Text>
        <View style={styles.tiles}>
          <View style={styles.tile}>
            <Text style={styles.tileValue}>{`${points}`}</Text>
            <Text style={styles.tileLabel}>points</Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tileValue}>{`${bestHere}/${total}`}</Text>
            <Text style={styles.tileLabel}>meilleur score</Text>
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        {nextSeries ? (
          <Button label="Série suivante" onPress={() => openLesson(nextSeries.id)} />
        ) : passed ? null : (
          <Button label="Revoir la leçon" onPress={() => openLesson(seriesId)} />
        )}
        <Button
          label="Refaire le quiz"
          variant={nextSeries || !passed ? 'ghost' : 'primary'}
          onPress={() => {
            start(seriesId);
            router.replace('/quiz/questions');
          }}
        />
        <Button
          label="Toutes les séries"
          variant="link"
          onPress={() => router.dismissTo('/quiz')}
        />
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
