import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import {
  countByPill,
  RENTAL_PILLS,
  rentalPill,
  type RentalPill,
  type RentalSide,
} from '@/features/rentals/rental-filters';
import { PILL_LABELS, rentalStateLabel } from '@/features/rentals/rental-labels';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { RentalRow } from '@/screens/my-rentals/rental-row';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

const SIDE_LABELS: Record<RentalSide, string> = {
  renter: 'Je loue',
  owner: 'On loue ma voiture',
};

function openRental(side: RentalSide, rental: RentalAsRenterItemDto | RentalAsOwnerItemDto) {
  if (side === 'renter') {
    router.push(`/rentals/${rental.id}` as Href);
  } else if (rental.status === 'pending') {
    router.push('/requests');
  } else {
    router.push(`/owner-rentals/${rental.id}` as Href);
  }
}

function RentalsList({ rentals }: { rentals: UserRentalsResponseDto }) {
  const hasBoth = rentals.as_renter.length > 0 && rentals.as_owner.length > 0;
  const [chosenSide, setChosenSide] = useState<RentalSide | null>(null);
  const [chosenPill, setChosenPill] = useState<RentalPill>('all');

  const side: RentalSide = hasBoth
    ? (chosenSide ?? 'renter')
    : rentals.as_renter.length > 0
      ? 'renter'
      : 'owner';
  const list: readonly (RentalAsRenterItemDto | RentalAsOwnerItemDto)[] =
    side === 'renter' ? rentals.as_renter : rentals.as_owner;
  const now = new Date();
  const counts = countByPill(list, side, now);
  // A pill emptied by a refresh (a rental paid elsewhere) falls back to "Tout".
  const pill = counts[chosenPill] > 0 ? chosenPill : 'all';
  const rows = list
    .map((rental) => ({ rental, pill: rentalPill(rental, side, now) }))
    .filter((row) => pill === 'all' || row.pill === pill);

  return (
    <View style={styles.list}>
      {hasBoth ? (
        <View accessibilityRole="tablist" style={styles.tabs}>
          {(['renter', 'owner'] as const).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="tab"
              accessibilityState={{ selected: item === side }}
              onPress={() => {
                setChosenSide(item);
                setChosenPill('all');
              }}
              style={[styles.tab, item === side ? styles.tabSelected : null]}
            >
              <Text style={[styles.tabLabel, item === side ? styles.tabLabelSelected : null]}>
                {SIDE_LABELS[item]}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.pills}>
          {RENTAL_PILLS.filter((item) => counts[item] > 0).map((item) => (
            <Chip
              key={item}
              label={PILL_LABELS[item]}
              count={counts[item]}
              selected={item === pill}
              onPress={() => setChosenPill(item)}
            />
          ))}
        </View>
      </ScrollView>
      {RENTAL_PILLS.filter((item) => item !== 'all').map((group) => {
        const groupRows = rows.filter((row) => row.pill === group);
        if (groupRows.length === 0) return null;
        return (
          <View key={group} style={styles.group}>
            <Text accessibilityRole="header" style={styles.groupTitle}>
              {PILL_LABELS[group]}
            </Text>
            <View style={styles.card}>
              {groupRows.map(({ rental, pill: rowPill }, index) => (
                <RentalRow
                  key={rental.id}
                  rental={rental}
                  pill={rowPill}
                  state={rentalStateLabel(rental, rowPill)}
                  last={index === groupRows.length - 1}
                  onPress={() => openRental(side, rental)}
                  onPay={
                    side === 'renter' && rowPill === 'toPay'
                      ? (id) => router.push(`/rentals/${id}/pay` as Href)
                      : undefined
                  }
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function MyRentalsScreen() {
  const rentals = useMyRentals();

  return (
    <Screen title="Mes locations">
      <QueryState
        query={rentals}
        skeleton="row"
        isEmpty={(data) => data.as_renter.length === 0 && data.as_owner.length === 0}
        empty={
          <EmptyState
            title="Pas encore de location"
            actionLabel="Trouver une voiture"
            onAction={() => router.push('/')}
          />
        }
      >
        {(data) => <RentalsList rentals={data} />}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  tabs: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radii.lg,
    backgroundColor: colors.neutralSoft,
  },
  tab: {
    flex: 1,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  tabSelected: { backgroundColor: colors.surface },
  tabLabel: { fontSize: fontSize.small, fontWeight: '600', color: colors.textMuted },
  tabLabelSelected: { color: colors.text },
  pills: { flexDirection: 'row', gap: spacing.sm },
  group: { gap: spacing.sm },
  // Prototype: « .t2 » 16 px, then a « .card » with padding 2 px 16 px.
  groupTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 2,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
});
