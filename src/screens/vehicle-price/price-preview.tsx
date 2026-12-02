import { StyleSheet, View } from 'react-native';

import type { PricePreviewDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PricePreviewProps = {
  preview: PricePreviewDto | undefined;
  /** PLATFORM_COMMISSION_RATE from the API, such as 0.15. */
  rate?: number;
  /** The driver's part, from the API amounts: the owner keeps all of it (D-039). */
  driverPart?: number;
};

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.label, strong ? styles.strong : null]}>{label}</Text>
      <Text style={[styles.value, strong ? styles.strong : null]}>{value}</Text>
    </View>
  );
}

/** "Le client paie / GoO garde 15 % / Vous recevez" for one price, as the API computes it. */
export function PricePreview({ preview, rate, driverPart }: PricePreviewProps) {
  if (!preview) return null;
  const kept = rate === undefined ? 'GoO garde' : `GoO garde ${Math.round(rate * 100)} %`;
  return (
    <View style={styles.container}>
      <Line label="Le client paie" value={formatAmount(preview.client_pays)} />
      <Line label={kept} value={formatAmount(preview.platform_fee)} />
      <Line label="Vous recevez" value={formatAmount(preview.owner_receives)} strong />
      {driverPart && driverPart > 0 ? (
        <Text style={styles.note}>
          {`Nous ne prenons pas de pourcentage sur le gain du chauffeur : les ${formatAmount(driverPart)} sont pour vous en entier.`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.neutralSoft,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
  value: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.text },
  strong: { fontWeight: '700', color: colors.success },
  note: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    fontWeight: '600',
    color: colors.danger,
  },
});
