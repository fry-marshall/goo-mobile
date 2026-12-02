import { Pressable, StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { Text } from '@/components/text';
import { useIsOnline } from '@/features/network/use-is-online';
import { formatAmount, formatShortDate } from '@/lib/format';
import { colors, radii, spacing } from '@/theme';

export type RequestRowProps = {
  rental: RentalAsOwnerItemDto;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
};

/** A compact white line of the prototype: amount in green, « Nom · dates », ✕ and a black « Oui ». */
export function RequestRow({ rental, onAccept, onReject }: RequestRowProps) {
  const name = rental.renter.display_name;
  const isOnline = useIsOnline();
  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <Text style={styles.amount}>{formatAmount(rental.owner_amount)}</Text>
        <View style={styles.line}>
          <Text style={styles.detail}>{name}</Text>
          <Text style={[styles.detail, styles.shrink]} numberOfLines={1}>
            {` · ${formatShortDate(rental.start_date)} → ${formatShortDate(rental.end_date)}`}
          </Text>
        </View>
        <Text style={styles.car} numberOfLines={1}>
          {`${rental.vehicle.brand} ${rental.vehicle.model}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Refuser ${name}`}
        onPress={() => onReject(rental.id)}
        style={styles.no}
      >
        <Text style={styles.noLabel}>✕</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Oui"
        accessibilityState={{ disabled: !isOnline }}
        disabled={!isOnline}
        onPress={() => onAccept(rental.id)}
        style={[styles.yes, !isOnline ? styles.off : null]}
      >
        <Text style={styles.yesLabel}>Oui</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  info: { flex: 1 },
  amount: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.received },
  line: { flexDirection: 'row' },
  detail: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.textMuted },
  shrink: { flexShrink: 1 },
  car: { fontSize: 12, lineHeight: 16, color: colors.textMuted },
  no: {
    width: 40,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLabel: { fontSize: 14, color: colors.text },
  yes: {
    width: 60,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.4 },
  yesLabel: { fontSize: 15, fontWeight: '700', color: colors.inkInverse },
});
