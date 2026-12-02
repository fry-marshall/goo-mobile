import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fontSize, lineHeight, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  leading?: ReactNode;
  actionLabel?: string;
  onPress?: () => void;
};

/** One line of a menu or a list: touching it opens, or runs its action. */
export function ListRow({ title, subtitle, value, leading, actionLabel, onPress }: ListRowProps) {
  const content = (
    <>
      {leading}
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={actionLabel ?? (value ? `${title}, ${value}` : title)}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xxs },
  title: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  value: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
});
