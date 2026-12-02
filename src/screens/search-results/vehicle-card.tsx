import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import type { VehicleSearchItemDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type VehicleCardProps = { vehicle: VehicleSearchItemDto; onPress: (id: string) => void };

export function vehicleName(vehicle: { brand: string; model: string }): string {
  return `${vehicle.brand} ${vehicle.model}`;
}

export function VehicleCard({ vehicle, onPress }: VehicleCardProps) {
  const name = vehicleName(vehicle);
  const where =
    vehicle.distance_km === null ? vehicle.area : `${vehicle.area} · ${vehicle.distance_km} km`;
  const total = formatAmount(vehicle.default_offer.total_price);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${where}, ${total}`}
      onPress={() => onPress(vehicle.id)}
      style={styles.card}
    >
      <View style={styles.photo}>
        {vehicle.main_photo ? (
          <Image source={vehicle.main_photo} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : null}
        <View style={styles.where}>
          <Text style={styles.whereText}>{where}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.total}>{total}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  photo: {
    height: sizes.skeletonCard,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.neutralSoft,
  },
  where: {
    position: 'absolute',
    left: spacing.md,
    top: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  whereText: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    flex: 1,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  total: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
});
