import { Pressable, StyleSheet, View } from 'react-native';

import type { VehicleOfferDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type OfferChoiceProps = {
  offers: readonly VehicleOfferDto[];
  withDriver: boolean;
  outsideCity: boolean;
  onChange: (choice: { withDriver: boolean; outsideCity: boolean }) => void;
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

/** The offer shown first: without a driver in the city, otherwise the first one of the API. */
export function defaultChoice(offers: readonly VehicleOfferDto[]): {
  withDriver: boolean;
  outsideCity: boolean;
} {
  const offer = findOffer(offers, false, false) ?? findOffer(offers, true, false) ?? offers[0];
  return { withDriver: offer?.with_driver ?? false, outsideCity: offer?.is_outside_city ?? false };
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
  const outside = findOffer(offers, withDriver, true);
  const city = findOffer(offers, withDriver, false);
  const asksDriver = selfCity !== undefined && driverCity !== undefined;

  return (
    <View style={styles.container}>
      {asksDriver ? (
        <View style={styles.question}>
          <Text style={styles.title}>Qui conduit ?</Text>
          <View accessibilityRole="radiogroup" style={styles.options}>
            <Option
              label="Je conduis"
              price={selfCity.daily_price}
              selected={!withDriver}
              onPress={() =>
                onChange({
                  withDriver: false,
                  outsideCity: outsideCity && findOffer(offers, false, true) !== undefined,
                })
              }
            />
            <Option
              label="Avec chauffeur"
              price={driverCity.daily_price}
              selected={withDriver}
              onPress={() =>
                onChange({
                  withDriver: true,
                  outsideCity: outsideCity && findOffer(offers, true, true) !== undefined,
                })
              }
            />
          </View>
        </View>
      ) : null}
      {outside ? (
        <View style={styles.question}>
          <Text style={styles.title}>{"Vous sortez d'Abidjan ?"}</Text>
          <View accessibilityRole="radiogroup" style={styles.options}>
            <Option
              label="Non"
              price={city?.daily_price}
              selected={!outsideCity}
              onPress={() => onChange({ withDriver, outsideCity: false })}
            />
            <Option
              label="Oui"
              price={outside.daily_price}
              selected={outsideCity}
              onPress={() => onChange({ withDriver, outsideCity: true })}
            />
          </View>
        </View>
      ) : (
        <View style={styles.cityOnly}>
          <Text style={styles.cityOnlyTitle}>{"Pas de sortie d'Abidjan"}</Text>
          <Text style={styles.cityOnlyText}>
            {withDriver
              ? 'Avec chauffeur, cette voiture reste dans Abidjan.'
              : "Le propriétaire ne laisse pas cette voiture sortir d'Abidjan."}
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
