import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { QUIZ_ROUND } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { seriesById } from '@/features/quiz/series';
import { QuizVisualImage } from '@/screens/quiz-question/quiz-illustration';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

/** "**Une barre** : on peut…" → the words between ** in bold. */
function RichText({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <Text style={styles.text}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <Text key={index} style={styles.bold}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

export function QuizLessonScreen() {
  const params = useLocalSearchParams<{ series?: string }>();
  const series = seriesById(Number(params.series ?? '1')) ?? seriesById(1);
  const start = useQuizStore((state) => state.start);
  const [position, setPosition] = useState(0);
  if (!series) return null;

  const card = series.lesson[position];
  if (!card) return null;
  const total = series.lesson.length;
  const isLast = position + 1 >= total;

  function startQuiz() {
    if (!series) return;
    start(series.id);
    // Replace, not push: the result opens a lesson again in its place, and « Retour » must lead
    // back to the list, never to an older copy of the same lesson.
    router.replace('/quiz/questions');
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour"
            hitSlop={4}
            onPress={() => (position > 0 ? setPosition(position - 1) : router.back())}
            style={styles.back}
          >
            <Icon name="back" size={22} />
          </Pressable>
          <View style={styles.headerTexts}>
            <Text style={styles.headerTitle}>{`Série ${series.id} · Leçon`}</Text>
            <Text style={styles.count}>{`À retenir ${position + 1} sur ${total}`}</Text>
          </View>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={startQuiz}>
            <Text style={styles.skip}>Passer au quiz</Text>
          </Pressable>
        </View>
        <View style={styles.progress}>
          {series.lesson.map((item, index) => (
            <View
              key={item.title}
              style={[styles.progressStep, index <= position ? styles.progressDone : null]}
            />
          ))}
        </View>
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={styles.panel}
        >
          {card.visuals.map((visual, index) => (
            <QuizVisualImage
              key={index}
              visual={visual}
              size={card.visuals.length === 1 ? 118 : card.visuals.length > 3 ? 64 : 84}
            />
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {card.title}
        </Text>
        <RichText text={card.text} />
      </ScrollView>
      <View style={styles.footer}>
        {isLast ? (
          <Button label={`Passer au quiz · ${QUIZ_ROUND} questions`} onPress={startQuiz} />
        ) : (
          <Button label="Suivant" onPress={() => setPosition(position + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { padding: spacing.xl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  back: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: { flex: 1 },
  headerTitle: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text },
  count: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  skip: { fontSize: fontSize.small, fontWeight: '700', color: colors.link },
  progress: { flexDirection: 'row', gap: spacing.xs },
  progressStep: {
    flex: 1,
    height: spacing.xs + spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  progressDone: { backgroundColor: colors.primary },
  panel: {
    height: 170,
    borderRadius: radii.xl,
    backgroundColor: '#F3F1EC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  text: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  bold: { fontWeight: '700', color: colors.text },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl },
});
