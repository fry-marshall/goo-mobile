import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { VehicleListItemResponseDto } from '@/api/generated/model';
import { Text } from '@/components/text';
import { latestDailyPrice } from '@/features/home/use-latest-vehicles';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';

export type LatestCarsProps = { cars: VehicleListItemResponseDto[] };

// Maquette « Accueil : nouvelles voitures », variante A: cards 128 px wide so the third one
// peeks out and shows that the row slides.
const CARD_WIDTH = 128;
const PHOTO_HEIGHT = 90;

/** « Nouvelles voitures »: the latest cars on GoO, in a row that slides, under the rounds. */
export function LatestCars({ cars }: LatestCarsProps) {
  if (cars.length === 0) return null;
  return (
    <View style={styles.container}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.title}>
          Nouvelles voitures
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tout voir"
          hitSlop={spacing.md}
          onPress={() => router.push('/search/when')}
          style={styles.all}
        >
          <Text style={styles.allText}>Tout voir</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + spacing.md}
        decelerationRate="fast"
        contentContainerStyle={styles.row}
      >
        {cars.map((car) => (
          <CarCard key={car.id} car={car} />
        ))}
      </ScrollView>
    </View>
  );
}

function CarCard({ car }: { car: VehicleListItemResponseDto }) {
  const name = `${car.brand} ${car.model}`;
  const price = latestDailyPrice(car);
  const priceText = price === null ? null : `${formatAmount(price)} / jour`;
  const photo = car.photos[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, car.area, priceText].filter(Boolean).join(', ')}
      onPress={() => router.push(`/cars/${car.id}` as Href)}
      style={styles.card}
    >
      <View style={styles.photo}>
        {photo ? (
          <Image
            source={photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
        ) : null}
        <View style={styles.chip}>
          <Text style={styles.chipText} numberOfLines={1}>
            {car.area}
          </Text>
        </View>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      {price === null ? null : (
        // Maquette: the amount bold, « / jour » thinner and grey.
        <Text style={styles.price}>
          {formatAmount(price)}
          <Text style={styles.perDay}> / jour</Text>
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // Same title as the rental sections: 18 bold.
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.text },
  all: { minHeight: sizes.touchTarget, justifyContent: 'center' },
  allText: { fontSize: fontSize.small, fontWeight: '700', color: colors.link },
  row: { gap: spacing.md },
  card: { width: CARD_WIDTH, gap: 6 },
  photo: {
    height: PHOTO_HEIGHT,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.neutralSoft,
  },
  chip: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    maxWidth: CARD_WIDTH - 2 * spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: spacing.xxs,
  },
  chipText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.text },
  name: { fontSize: fontSize.sub, fontWeight: '700', color: colors.text },
  price: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  perDay: { fontWeight: '500', color: colors.textMuted },
});
