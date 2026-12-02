import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { Money } from '@/components/money';
import { formatShortDate } from '@/lib/format';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RentalRowProps = {
  rental: RentalAsRenterItemDto | RentalAsOwnerItemDto;
  state: string;
  onPress: (id: string) => void;
  onPay?: (id: string) => void;
};

function amountOf(rental: RentalAsRenterItemDto | RentalAsOwnerItemDto): number {
  return 'owner_amount' in rental ? rental.owner_amount : rental.total_price;
}

export function RentalRow({ rental, state, onPress, onPay }: RentalRowProps) {
  const { vehicle } = rental;
  const name = `${vehicle.brand} ${vehicle.model}`;
  const dates = `${formatShortDate(rental.start_date)} → ${formatShortDate(rental.end_date)}`;
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${dates}, ${state}`}
        onPress={() => onPress(rental.id)}
        style={styles.row}
      >
        <Image
          source={vehicle.main_photo ?? undefined}
          style={styles.photo}
          contentFit="cover"
          accessible={false}
        />
        <View style={styles.texts}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.detail}>{dates}</Text>
          <Text style={styles.detail}>{state}</Text>
        </View>
        <Money amount={amountOf(rental)} />
      </Pressable>
      {onPay ? <Button label="Payer" onPress={() => onPay(rental.id)} needsNetwork /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.skeletonRow,
  },
  photo: {
    width: sizes.round,
    height: sizes.touchTarget,
    borderRadius: radii.sm,
    backgroundColor: colors.neutralSoft,
  },
  texts: { flex: 1, gap: spacing.xxs },
  name: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  detail: { fontSize: fontSize.small, color: colors.textMuted },
});
