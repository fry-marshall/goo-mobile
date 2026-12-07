import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { QUIZ_ROUND } from '@/features/quiz/questions';
import { nextSeriesId, passedCount, useQuizProgressStore } from '@/features/quiz/quiz-progress';
import { quizStars, starsLabel } from '@/features/quiz/quiz-store';
import { PASS_SCORE, QUIZ_SERIES, type QuizSeries } from '@/features/quiz/series';
import { QuizVisualImage } from '@/screens/quiz-question/quiz-illustration';
import { Stars } from '@/screens/quiz-series/stars';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';

function openLesson(seriesId: number) {
  router.push({ pathname: '/quiz/lesson', params: { series: String(seriesId) } });
}

function SeriesRow({
  series,
  best,
  next,
}: {
  series: QuizSeries;
  best: number | undefined;
  next: boolean;
}) {
  const passed = best !== undefined && best >= PASS_SCORE;
  const stars = best === undefined ? 0 : quizStars(best, QUIZ_ROUND);
  const state =
    best === undefined
      ? null
      : passed
        ? `Série ${series.id} réussie, ${starsLabel(stars)}`
        : `Série ${series.id} : ${best} / ${QUIZ_ROUND}, ${starsLabel(stars)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        state
          ? `Série ${series.id}, ${series.title}, ${passed ? 'réussie' : `${best} / ${QUIZ_ROUND}`}, ${starsLabel(stars)}`
          : `Série ${series.id}, ${series.title}`
      }
      onPress={() => openLesson(series.id)}
      style={[styles.row, next ? styles.rowNext : null]}
    >
      <View style={styles.tile}>
        <QuizVisualImage visual={series.icon} size={40} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={styles.rowKicker}>{`Série ${series.id}`}</Text>
        <Text style={styles.rowTitle}>{series.title}</Text>
        <Text style={styles.rowDetail}>{`Leçon · quiz de ${QUIZ_ROUND} questions`}</Text>
      </View>
      {state ? (
        <View accessible accessibilityLabel={state} style={styles.state}>
          <Stars stars={stars} />
          <Text style={passed ? styles.passed : styles.score}>
            {passed ? 'Réussie' : `${best} / ${QUIZ_ROUND}`}
          </Text>
        </View>
      ) : next ? (
        <Text style={styles.todo}>À faire</Text>
      ) : null}
    </Pressable>
  );
}

export function QuizSeriesScreen() {
  const best = useQuizProgressStore((state) => state.best);
  const done = passedCount(best);
  const next = nextSeriesId(best);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <View style={styles.top}>
          <BackButton />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          Code de la route
        </Text>
        <Text style={styles.detail}>5 séries. Dans chacune : une petite leçon, puis un quiz.</Text>
        <View style={styles.progress}>
          <View style={styles.meter}>
            <View style={[styles.meterFill, { width: `${done * 20}%` }]} />
          </View>
          <Text
            style={styles.progressLabel}
          >{`${done} ${done > 1 ? 'réussies' : 'réussie'} sur 5`}</Text>
        </View>
        {QUIZ_SERIES.map((series) => (
          <SeriesRow
            key={series.id}
            series={series}
            best={best[series.id]}
            next={series.id === next}
          />
        ))}
      </ScrollView>
      <View style={styles.footer}>
        {next === null ? (
          <Button label="Tout revoir depuis la série 1" onPress={() => openLesson(1)} />
        ) : (
          <Button
            label={`${done > 0 || best[next] !== undefined ? 'Continuer' : 'Commencer'} : série ${next}`}
            onPress={() => openLesson(next)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  top: { flexDirection: 'row' },
  title: {
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  meter: {
    flex: 1,
    height: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  meterFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.primary },
  progressLabel: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    fontWeight: '700',
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowNext: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  tile: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: '#F3F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: { flex: 1 },
  rowKicker: {
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
  rowTitle: {
    fontSize: fontSize.sub,
    lineHeight: lineHeight.sub,
    fontWeight: '700',
    color: colors.text,
  },
  rowDetail: {
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
  state: { alignItems: 'flex-end', gap: spacing.xs },
  passed: { fontSize: fontSize.caption, fontWeight: '700', color: colors.success },
  score: { fontSize: fontSize.caption, fontWeight: '700', color: colors.textMuted },
  todo: { fontSize: fontSize.caption, fontWeight: '700', color: colors.link },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl, paddingTop: spacing.sm },
});
