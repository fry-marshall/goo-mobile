import { Pressable, StyleSheet, View } from 'react-native';

import type { VehicleOfferDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

/** What the person picked; null until they pick (nothing is chosen for them, Shallmar 2/12). */
export type OfferPick = { withDriver: boolean | null; outsideCity: boolean | null };

export type OfferChoiceProps = {
  offers: readonly VehicleOfferDto[];
  withDriver: boolean | null;
  outsideCity: boolean | null;
  onChange: (choice: OfferPick) => void;
};

export function findOffer(
  offers: readonly VehicleOfferDto[],
  withDriver: boolean,
  outsideCity: boolean,
): VehicleOfferDto | undefined {
  return offers.find(
    (offer) => offer.with_driver === withDriver && offer.is_outside_city === outsideCity,
  );
}

/** « Qui conduit ? » is asked only when the car has both offers in the city. */
export function asksDriver(offers: readonly VehicleOfferDto[]): boolean {
  return (
    findOffer(offers, false, false) !== undefined && findOffer(offers, true, false) !== undefined
  );
}

/** « Vous sortez de la ville ? » is asked only when both prices exist for this driver choice. */
export function asksOutside(offers: readonly VehicleOfferDto[], withDriver: boolean): boolean {
  return (
    findOffer(offers, withDriver, false) !== undefined &&
    findOffer(offers, withDriver, true) !== undefined
  );
}

/**
 * The offer once every question asked is answered; a question that is not asked takes the
 * only answer the car has. undefined while the person still has to choose.
 */
export function chosenOffer(
  offers: readonly VehicleOfferDto[],
  pick: OfferPick,
): VehicleOfferDto | undefined {
  const withDriver = asksDriver(offers)
    ? pick.withDriver
    : !offers.some((offer) => !offer.with_driver);
  if (withDriver === null) return undefined;
  if (asksOutside(offers, withDriver)) {
    return pick.outsideCity === null ? undefined : findOffer(offers, withDriver, pick.outsideCity);
  }
  return findOffer(offers, withDriver, false) ?? findOffer(offers, withDriver, true);
}

/** The driver answer, asked or not: null while « Qui conduit ? » waits for an answer. */
export function driverOf(offers: readonly VehicleOfferDto[], pick: OfferPick): boolean | null {
  return asksDriver(offers) ? pick.withDriver : !offers.some((offer) => !offer.with_driver);
}

function Option({
  label,
  price,
  selected,
  onPress,
}: {
  label: string;
  price?: number;
  selected: boolean;
  onPress: () => void;
}) {
  const priceText = price === undefined ? null : `${formatAmount(price)} / jour`;
  return (
    <Pressable
      accessible
      accessibilityRole="radio"
      accessibilityLabel={priceText ? `${label}, ${priceText}` : label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.option, selected ? styles.selected : null]}
    >
      <Text style={[styles.label, selected ? styles.labelSelected : null]}>{label}</Text>
      {priceText ? <Text style={styles.price}>{priceText}</Text> : null}
    </Pressable>
  );
}

export function OfferChoice({ offers, withDriver, outsideCity, onChange }: OfferChoiceProps) {
  const selfCity = findOffer(offers, false, false);
  const driverCity = findOffer(offers, true, false);
  const driver = driverOf(offers, { withDriver, outsideCity });
  const outside = driver === null ? undefined : findOffer(offers, driver, true);
  const city = driver === null ? undefined : findOffer(offers, driver, false);

  return (
    <View style={styles.container}>
      {selfCity && driverCity ? (
        <View style={styles.question}>
          <Text style={styles.title}>Qui conduit ?</Text>
          <View accessibilityRole="radiogroup" style={styles.options}>
            <Option
              label="Je conduis"
              price={selfCity.daily_price}
              selected={withDriver === false}
              onPress={() => onChange({ withDriver: false, outsideCity: null })}
            />
            <Option
              label="Avec chauffeur"
              price={driverCity.daily_price}
              selected={withDriver === true}
              onPress={() => onChange({ withDriver: true, outsideCity: null })}
            />
          </View>
        </View>
      ) : null}
      {driver === null ? null : outside && city ? (
        <View style={styles.question}>
          <Text style={styles.title}>{'Vous sortez de la ville ?'}</Text>
          <View accessibilityRole="radiogroup" style={styles.options}>
            <Option
              label="Non"
              price={city?.daily_price}
              selected={outsideCity === false}
              onPress={() => onChange({ withDriver, outsideCity: false })}
            />
            <Option
              label="Oui"
              price={outside.daily_price}
              selected={outsideCity === true}
              onPress={() => onChange({ withDriver, outsideCity: true })}
            />
          </View>
        </View>
      ) : (
        <View style={styles.cityOnly}>
          <Text style={styles.cityOnlyTitle}>{'Pas de sortie de la ville'}</Text>
          <Text style={styles.cityOnlyText}>
            {driver
              ? 'Avec chauffeur, cette voiture reste dans sa ville.'
              : 'Le propriétaire ne laisse pas cette voiture sortir de sa ville.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  question: { gap: spacing.sm },
  // Said at the time of renting (Shallmar, 2/12): the car cannot leave the city.
  cityOnly: {
    gap: spacing.xxs,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.primaryTint,
  },
  cityOnlyTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.link },
  cityOnlyText: { fontSize: fontSize.small, color: colors.textSecondary },
  title: { fontSize: fontSize.bodyLarge, fontWeight: '700', color: colors.text },
  options: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  selected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  label: { fontSize: fontSize.body, fontWeight: '700', color: colors.textSecondary },
  labelSelected: { color: colors.primaryStrong },
  price: { fontSize: fontSize.small, color: colors.text },
});
