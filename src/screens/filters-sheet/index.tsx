import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type {
  FacetCountDto,
  VehiclesFindAvailableSeats,
  VehiclesFindAvailableTransmission,
  VehiclesFindAvailableTypesItem,
} from '@/api/generated/model';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Sheet } from '@/components/sheet';
import { activeFiltersCount } from '@/features/search/search-params';
import {
  EMPTY_FILTERS,
  useSearchStore,
  type PriceRange,
  type SearchFilters,
} from '@/features/search/search-store';
import { useVehicleSearchCount } from '@/features/search/use-vehicle-search';
import { TRANSMISSION_LABELS, VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import { colors, fontSize, spacing } from '@/theme';

const TYPES = Object.keys(VEHICLE_TYPE_LABELS) as VehiclesFindAvailableTypesItem[];
const TRANSMISSIONS: readonly VehiclesFindAvailableTransmission[] = ['automatic', 'manual'];
const SEATS: readonly { value: VehiclesFindAvailableSeats; label: string }[] = [
  { value: 5, label: '5' },
  { value: 7, label: '7 et +' },
];
// `facet` is the name of the range in the counts of the API (price_ranges).
const PRICES: readonly { value: PriceRange; facet: string; label: string; detail: string }[] = [
  { value: 'small', facet: '0-20000', label: 'Petit prix', detail: "jusqu'à 20 000 F" },
  { value: 'medium', facet: '20000-40000', label: 'Moyen', detail: '20 à 40 000 F' },
  { value: 'comfort', facet: '40000+', label: 'Confort', detail: '40 000 F et +' },
];

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** A choice is greyed when the API counts no car for it, unless it is already chosen. */
function isEmptyChoice(
  facets: readonly FacetCountDto[] | undefined,
  value: string,
  selected: boolean,
): boolean {
  if (!facets || selected) return false;
  return (facets.find((facet) => facet.value === value)?.count ?? 0) === 0;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.choices}>{children}</View>
    </View>
  );
}

export function FiltersSheetScreen() {
  const criteria = useSearchStore();
  const apply = useSearchStore((state) => state.apply);
  const [draft, setDraft] = useState<SearchFilters>(criteria.filters);
  const count = useVehicleSearchCount({ ...criteria, filters: draft });
  const facets = count.data?.facets;
  const total = count.data?.total;

  function update(patch: Partial<SearchFilters>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function close() {
    if (router.canGoBack()) router.back();
    else router.dismissTo('/search');
  }

  const validateLabel =
    total === undefined
      ? 'Voir les voitures'
      : `Voir ${total} ${total > 1 ? 'voitures' : 'voiture'}`;

  return (
    <Sheet title="Filtres" onClose={close}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {activeFiltersCount(draft) > 0 ? (
          <Button label="Tout effacer" variant="link" onPress={() => setDraft(EMPTY_FILTERS)} />
        ) : null}
        <Section title="Quel type de voiture ?">
          {TYPES.map((type) => {
            const selected = draft.types.includes(type);
            return (
              <Chip
                key={type}
                label={VEHICLE_TYPE_LABELS[type]}
                selected={selected}
                disabled={isEmptyChoice(facets?.types, type, selected)}
                onPress={() => update({ types: toggle(draft.types, type) })}
              />
            );
          })}
        </Section>
        {facets && facets.brands.length > 0 ? (
          <Section title="Quelle marque ?">
            {facets.brands.map((brand) => {
              const selected = draft.brands.includes(brand.value);
              return (
                <Chip
                  key={brand.value}
                  label={brand.value}
                  selected={selected}
                  disabled={isEmptyChoice(facets.brands, brand.value, selected)}
                  onPress={() => update({ brands: toggle(draft.brands, brand.value) })}
                />
              );
            })}
          </Section>
        ) : null}
        <Section title="Quelle boîte de vitesse ?">
          {TRANSMISSIONS.map((transmission) => {
            const selected = draft.transmission === transmission;
            return (
              <Chip
                key={transmission}
                label={TRANSMISSION_LABELS[transmission]}
                selected={selected}
                disabled={isEmptyChoice(facets?.transmissions, transmission, selected)}
                onPress={() => update({ transmission: selected ? null : transmission })}
              />
            );
          })}
        </Section>
        <Section title="Combien de places ?">
          {SEATS.map((seats) => {
            const selected = draft.seats === seats.value;
            return (
              <Chip
                key={seats.value}
                label={seats.label}
                selected={selected}
                disabled={isEmptyChoice(facets?.seats, String(seats.value), selected)}
                onPress={() => update({ seats: selected ? null : seats.value })}
              />
            );
          })}
        </Section>
        <Section title="Quel prix par jour ?">
          {PRICES.map((price) => {
            const selected = draft.priceRange === price.value;
            return (
              <Chip
                key={price.value}
                label={price.label}
                detail={price.detail}
                selected={selected}
                disabled={isEmptyChoice(facets?.price_ranges, price.facet, selected)}
                onPress={() => update({ priceRange: selected ? null : price.value })}
              />
            );
          })}
        </Section>
      </ScrollView>
      <Button
        label={validateLabel}
        disabled={total === undefined || count.isFetching}
        onPress={() => {
          apply({ filters: draft });
          close();
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: { gap: spacing.lg },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
