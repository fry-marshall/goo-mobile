import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

/** Prototype colors of a payment or earning state (« À payer », « Payé », « En attente »…). */
export const TAG_TONES = {
  wait: { color: colors.link, backgroundColor: colors.primarySoft },
  done: { color: colors.received, backgroundColor: colors.successSoft },
  off: { color: colors.textMuted, backgroundColor: colors.neutralSoft },
  bad: { color: colors.danger, backgroundColor: colors.dangerSoft },
} as const;
export type TagTone = keyof typeof TAG_TONES;

export function StatusTag({
  label,
  tone,
  large = false,
}: {
  label: string;
  tone: TagTone;
  large?: boolean;
}) {
  return <Text style={[large ? styles.tagLarge : styles.tag, TAG_TONES[tone]]}>{label}</Text>;
}

/** « Payé en novembre / 158 000 F » on top of the list. */
export function MonthTotal({
  label,
  amount,
  color = colors.text,
}: {
  label: string;
  amount: string;
  color?: string;
}) {
  return (
    <View style={styles.totalCard}>
      <Text style={styles.totalLabel}>{label}</Text>
      <Text style={[styles.totalAmount, { color }]}>{amount}</Text>
    </View>
  );
}

/** The « Tout / À payer / Payés » pills (prototype « .fpill »). */
export function FilterPills<T extends string>({
  pills,
  value,
  onChange,
}: {
  pills: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.pills}
    >
      {pills.map((pill) => {
        const selected = pill.value === value;
        return (
          <Pressable
            key={pill.value}
            accessibilityRole="button"
            accessibilityLabel={pill.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(pill.value)}
            style={[styles.pill, selected ? styles.pillOn : null]}
          >
            <Text style={[styles.pillText, selected ? styles.pillTextOn : null]}>{pill.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** The white card holding the rows. */
export function MoneyCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function MoneyRow({
  title,
  detail,
  amount,
  amountColor = colors.text,
  tag,
  tone,
  last = false,
  accessibilityLabel,
  onPress,
}: {
  title: string;
  detail: string;
  amount: string;
  amountColor?: string;
  tag: string;
  tone: TagTone;
  last?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.row, last ? null : styles.rowLine, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>{amount}</Text>
        <StatusTag label={tag} tone={tone} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  totalCard: {
    padding: spacing.lg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  totalLabel: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  totalAmount: { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.5 },
  pills: { gap: spacing.sm },
  pill: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
  },
  pillOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  pillText: { fontSize: 14, fontWeight: '600', color: '#3A3631' },
  pillTextOn: { color: colors.text },
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 2,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 13 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  pressed: { opacity: 0.6 },
  texts: { flex: 1 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.text },
  detail: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  right: { alignItems: 'flex-end', gap: 3 },
  amount: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  tag: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 9,
    overflow: 'hidden',
  },
  tagLarge: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
});

/** « Vous avez payé / 30 000 F / Payé » centred on top of a detail. */
export function AmountHeader({
  label,
  amount,
  color = colors.text,
  tag,
  tone,
}: {
  label: string;
  amount: string;
  color?: string;
  tag: string;
  tone: TagTone;
}) {
  return (
    <View style={detailStyles.header}>
      <Text style={detailStyles.headerLabel}>{label}</Text>
      <Text style={[detailStyles.headerAmount, { color }]}>{amount}</Text>
      <StatusTag label={tag} tone={tone} large />
    </View>
  );
}

/** The lines of a detail in a bordered card, a thin line between each. */
export function DetailLines({ lines }: { lines: readonly { label: string; value: string }[] }) {
  return (
    <View style={detailStyles.card}>
      {lines.map((line, index) => (
        <View
          key={line.label}
          style={[detailStyles.line, index === lines.length - 1 ? null : detailStyles.lineBorder]}
        >
          <Text style={detailStyles.label}>{line.label}</Text>
          <Text style={detailStyles.value}>{line.value}</Text>
        </View>
      ))}
    </View>
  );
}

const detailStyles = StyleSheet.create({
  header: { alignItems: 'center', gap: 2, paddingTop: 6, paddingBottom: 2 },
  headerLabel: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  headerAmount: { fontSize: 36, lineHeight: 44, fontWeight: '700' },
  card: {
    paddingHorizontal: spacing.lg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 11,
  },
  lineBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  label: { fontSize: 15, lineHeight: 20, color: colors.textMuted },
  value: {
    flex: 1,
    textAlign: 'right',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text,
  },
});
