import { Link, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { VehicleDetailResponseDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { LISTING_STATE_LABELS } from '@/features/vehicles/labels';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

export type OwnerVehicleScreenProps = { id: string };

function rows(id: string): readonly { label: string; href: Href }[] {
  return [
    { label: 'Les prix par jour', href: { pathname: '/vehicles/[id]/price', params: { id } } },
    {
      label: 'Mes disponibilités',
      href: { pathname: '/vehicles/[id]/availability', params: { id } },
    },
    { label: 'Photos', href: { pathname: '/vehicles/[id]/photos', params: { id } } },
    { label: 'La voiture', href: { pathname: '/vehicles/[id]/details', params: { id } } },
    { label: 'Où la récupérer', href: { pathname: '/vehicles/[id]/location', params: { id } } },
    { label: 'Gains envoyés sur', href: { pathname: '/vehicles/[id]/payout', params: { id } } },
  ];
}

/** What the owner must know about the state of the car (D-008). */
function StateBanner({ vehicle }: { vehicle: VehicleDetailResponseDto }) {
  if (vehicle.listing_state === 'in_review') {
    return (
      <View style={[styles.banner, styles.review]}>
        <Text style={styles.bannerTitle}>GoO vérifie votre voiture</Text>
        <Text style={styles.bannerDetail}>En général moins de 24 h</Text>
      </View>
    );
  }
  if (vehicle.listing_state === 'photos_missing') {
    return (
      <View style={[styles.banner, styles.review]}>
        <Text style={styles.bannerTitle}>{LISTING_STATE_LABELS.photos_missing}</Text>
        <Text style={styles.bannerDetail}>Sans photos, les clients ne voient pas la voiture.</Text>
        <Button
          label="Ajouter les photos"
          variant="dark"
          onPress={() =>
            router.push({ pathname: '/vehicles/[id]/photos', params: { id: vehicle.id } })
          }
        />
      </View>
    );
  }
  if (!vehicle.listing_state) return null;
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerTitle}>{LISTING_STATE_LABELS[vehicle.listing_state]}</Text>
    </View>
  );
}

export function OwnerVehicleScreen({ id }: OwnerVehicleScreenProps) {
  const vehicle = useOwnerVehicle(id);

  return (
    <Screen>
      <BackButton />
      <QueryState query={vehicle} skeleton="header" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(data) => (
          <View style={styles.body}>
            <Text accessibilityRole="header" style={styles.title}>
              {`${data.brand} ${data.model} · ${data.year}`}
            </Text>
            <StateBanner vehicle={data} />
            {rows(id).map((row) => (
              <Link key={row.label} href={row.href} asChild>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={row.label}
                  style={styles.row}
                >
                  <Text style={styles.rowLabel}>{row.label}</Text>
                  <Text style={styles.rowAction}>Changer</Text>
                </Pressable>
              </Link>
            ))}
          </View>
        )}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  banner: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.neutralSoft,
  },
  review: { backgroundColor: colors.primarySoft },
  bannerTitle: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '700',
    color: colors.text,
  },
  bannerDetail: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    color: colors.textSecondary,
  },
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    paddingVertical: spacing.sm,
  },
  rowLabel: { fontSize: fontSize.body, color: colors.text },
  rowAction: { fontSize: fontSize.body, fontWeight: '600', color: colors.link },
});
