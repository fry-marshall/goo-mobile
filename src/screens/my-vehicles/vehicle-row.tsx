import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import type { VehicleMyListItemResponseDto } from '@/api/generated/model';
import { LISTING_STATE_LABELS } from '@/features/vehicles/labels';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type VehicleRowProps = {
  vehicle: VehicleMyListItemResponseDto;
  onPress: (id: string) => void;
};

const STATE_COLORS: Record<VehicleMyListItemResponseDto['listing_state'], string> = {
  online: colors.success,
  in_review: colors.primaryStrong,
  paused: colors.textMuted,
  photos_missing: colors.danger,
};

/** The price shown on the row: in the city, without a driver when the car is offered so. */
function dailyPrice(vehicle: VehicleMyListItemResponseDto): number | null {
  return vehicle.daily_price ?? vehicle.daily_price_driver;
}

export function VehicleRow({ vehicle, onPress }: VehicleRowProps) {
  const name = `${vehicle.brand} ${vehicle.model}`;
  const price = dailyPrice(vehicle);
  const state = LISTING_STATE_LABELS[vehicle.listing_state];
  const details =
    price === null ? `${vehicle.year}` : `${vehicle.year} · ${formatAmount(price)} / jour`;
  const photo = vehicle.photos[0];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={state}
      onPress={() => onPress(vehicle.id)}
      style={styles.row}
    >
      <View style={styles.photo}>
        {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      </View>
      <View style={styles.texts}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.details}>{details}</Text>
        <Text style={[styles.state, { color: STATE_COLORS[vehicle.listing_state] }]}>{state}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  photo: {
    width: sizes.round,
    height: sizes.round,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.neutralSoft,
  },
  texts: { flex: 1, gap: spacing.xxs },
  name: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '700',
    color: colors.text,
  },
  details: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
  state: { fontSize: fontSize.small, lineHeight: lineHeight.small, fontWeight: '600' },
});
