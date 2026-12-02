import { Pressable, StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { Money } from '@/components/money';
import { formatShortDate } from '@/lib/format';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RequestRowProps = {
  rental: RentalAsOwnerItemDto;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
};

export function RequestRow({ rental, onAccept, onReject }: RequestRowProps) {
  const name = rental.renter.display_name;
  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <Money amount={rental.owner_amount} size="title" tone="received" />
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.car}>{`${rental.vehicle.brand} ${rental.vehicle.model}`}</Text>
        <Text style={styles.dates}>
          {`${formatShortDate(rental.start_date)} → ${formatShortDate(rental.end_date)}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Refuser ${name}`}
        onPress={() => onReject(rental.id)}
        style={styles.reject}
      >
        <Text style={styles.rejectLabel}>✕</Text>
      </Pressable>
      <Button label="Oui" onPress={() => onAccept(rental.id)} needsNetwork />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  info: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  car: { fontSize: fontSize.body, color: colors.textSecondary },
  dates: { fontSize: fontSize.body, color: colors.textMuted },
  reject: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.neutralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectLabel: { fontSize: fontSize.title, color: colors.text },
});
