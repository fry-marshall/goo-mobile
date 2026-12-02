import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { ProgressBar } from '@/components/progress-bar';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type StepHeaderProps = { step: number; total: number; title: string; detail?: string };

/** Back button, progress bar and title of a step of a multi-step flow. */
export function StepHeader({ step, total, title, detail }: StepHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <BackButton />
        <View style={styles.bar}>
          <ProgressBar step={step} total={total} />
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bar: { flex: 1 },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
});
