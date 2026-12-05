import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type {
  VehiclesFindAvailableSeats,
  VehiclesFindAvailableTransmission,
  VehiclesFindAvailableTypesItem,
} from '@/api/generated/model';
import { Button } from '@/components/button';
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
import { Text } from '@/components/text';

const TYPES = Object.keys(VEHICLE_TYPE_LABELS) as VehiclesFindAvailableTypesItem[];
const TRANSMISSIONS: readonly VehiclesFindAvailableTransmission[] = ['automatic', 'manual'];
const SEATS: readonly { value: VehiclesFindAvailableSeats; label: string }[] = [
  { value: 5, label: '5 places' },
  { value: 7, label: '7 places et +' },
];
const PRICES: readonly { value: PriceRange; label: string; detail: string }[] = [
  { value: 'small', label: 'Petit prix', detail: "jusqu'à 20 000 F" },
  { value: 'medium', label: 'Moyen', detail: '20 à 40 000 F' },
  { value: 'comfort', label: 'Confort', detail: '40 000 F et +' },
];

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

const PEOPLE = { ios: 'person.2', android: 'group' } as SymbolViewProps['name'];

function Section({
  title,
  grid = false,
  children,
}: {
  title: string;
  /** Equal tiles on one line (gearbox, seats, price), as in the prototype. */
  grid?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={grid ? styles.grid : styles.choices}>{children}</View>
    </View>
  );
}

type ChoiceProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Second line of a price tile: « jusqu'à 20 000 F ». */
  detail?: string;
  icon?: SymbolViewProps['name'];
  /** An equal-width tile instead of a pill. */
  tile?: boolean;
};

/** A filter choice: white, orange border once chosen. Never greyed (rule of the recette). */
function Choice({ label, selected, onPress, detail, icon, tile = false }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        tile ? styles.tile : styles.pill,
        detail ? styles.priceTile : null,
        selected ? styles.on : null,
      ]}
    >
      <View style={styles.choiceLine}>
        {icon ? <SymbolView name={icon} size={16} tintColor={colors.text} /> : null}
        <Text style={styles.choiceLabel} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {detail ? (
        <Text style={styles.choiceDetail} numberOfLines={1}>
          {detail}
        </Text>
      ) : null}
    </Pressable>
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
    <Sheet
      title="Filtres"
      onClose={close}
      action={
        activeFiltersCount(draft) > 0
          ? { label: 'Tout effacer', onPress: () => setDraft(EMPTY_FILTERS) }
          : undefined
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <Section title="Quel type de voiture ?">
          {TYPES.map((type) => {
            const selected = draft.types.includes(type);
            return (
              <Choice
                key={type}
                label={VEHICLE_TYPE_LABELS[type]}
                selected={selected}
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
                <Choice
                  key={brand.value}
                  label={brand.value}
                  selected={selected}
                  onPress={() => update({ brands: toggle(draft.brands, brand.value) })}
                />
              );
            })}
          </Section>
        ) : null}
        <Section title="Quelle boîte de vitesse ?" grid>
          {TRANSMISSIONS.map((transmission) => {
            const selected = draft.transmission === transmission;
            return (
              <Choice
                key={transmission}
                label={TRANSMISSION_LABELS[transmission]}
                tile
                selected={selected}
                onPress={() => update({ transmission: selected ? null : transmission })}
              />
            );
          })}
        </Section>
        <Section title="Combien de places ?" grid>
          {SEATS.map((seats) => {
            const selected = draft.seats === seats.value;
            return (
              <Choice
                key={seats.value}
                label={seats.label}
                icon={PEOPLE}
                tile
                selected={selected}
                onPress={() => update({ seats: selected ? null : seats.value })}
              />
            );
          })}
        </Section>
        <Section title="Quel prix par jour ?" grid>
          {PRICES.map((price) => {
            const selected = draft.priceRange === price.value;
            return (
              <Choice
                key={price.value}
                label={price.label}
                detail={price.detail}
                tile
                selected={selected}
                onPress={() => update({ priceRange: selected ? null : price.value })}
              />
            );
          })}
        </Section>
      </ScrollView>
      <Button
        label={validateLabel}
        disabled={total === undefined || total === 0 || count.isFetching}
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
  // More air between the questions and their choices (Shallmar, 5/12).
  content: { gap: spacing.xl, paddingBottom: spacing.md },
  section: { gap: spacing.md },
  sectionTitle: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grid: { flexDirection: 'row', gap: spacing.sm },
  pill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  tile: {
    flex: 1,
    height: 38,
    paddingHorizontal: 6,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceTile: { height: 44, borderRadius: 14 },
  on: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  choiceLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  choiceLabel: { fontSize: fontSize.small, fontWeight: '600', color: colors.text },
  choiceDetail: { fontSize: fontSize.caption, fontWeight: '600', color: colors.textMuted },
});
