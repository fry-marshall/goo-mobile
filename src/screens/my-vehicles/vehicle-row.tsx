import { Image } from 'expo-image';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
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

/** The colored label of the prototype: text and background per state. */
const STATE_COLORS: Record<
  VehicleMyListItemResponseDto['listing_state'],
  { color: string; backgroundColor: string }
> = {
  online: { color: colors.success, backgroundColor: colors.successSoft },
  in_review: { color: colors.link, backgroundColor: colors.primarySoft },
  paused: { color: colors.textMuted, backgroundColor: colors.neutralSoft },
  photos_missing: { color: colors.danger, backgroundColor: colors.dangerSoft },
};

const CHEVRON = { ios: 'chevron.right', android: 'chevron_right' } as SymbolViewProps['name'];

/** The price shown on the row: in the city, without a driver when the car is offered so. */
function dailyPrice(vehicle: VehicleMyListItemResponseDto): number | null {
  return vehicle.daily_price ?? vehicle.daily_price_driver;
}

export function VehicleRow({ vehicle, onPress }: VehicleRowProps) {
  const name = `${vehicle.brand} ${vehicle.model}`;
  const price = dailyPrice(vehicle);
  const state = LISTING_STATE_LABELS[vehicle.listing_state];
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
        <Text style={styles.name} numberOfLines={1}>
          {name} <Text style={styles.year}>{String(vehicle.year)}</Text>
        </Text>
        {price === null ? null : (
          <Text style={styles.details}>{`${formatAmount(price)} / jour`}</Text>
        )}
        <Text style={[styles.state, STATE_COLORS[vehicle.listing_state]]}>{state}</Text>
      </View>
      <SymbolView name={CHEVRON} size={16} weight="semibold" tintColor={colors.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: 10,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  photo: {
    width: 84,
    height: 64,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: '#E9E6E1',
  },
  texts: { flex: 1, gap: 3 },
  name: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '700',
    color: colors.text,
  },
  year: { fontSize: fontSize.small, fontWeight: '500', color: colors.textMuted },
  details: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  state: {
    alignSelf: 'flex-start',
    fontSize: fontSize.caption,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
