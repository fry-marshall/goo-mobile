import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/fetcher';

import type { VehicleDetailResponseDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { LISTING_STATE_LABELS } from '@/features/vehicles/labels';
import { getErrorMessage } from '@/features/errors/messages';
import { VEHICLE_ERROR_MESSAGES, VEHICLE_HAS_UPCOMING_RENTALS } from '@/features/vehicles/messages';
import { useDeleteVehicle } from '@/features/vehicles/use-delete-vehicle';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { useUpdateVehicle } from '@/features/vehicles/use-update-vehicle';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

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

function visibility(vehicle: VehicleDetailResponseDto): string {
  return vehicle.listing_state === 'online'
    ? 'Les clients la voient'
    : 'Les clients ne la voient pas';
}

/**
 * The switch only makes sense once GoO has checked the car: before that, the API does not say
 * whether it is paused, and the banner already says what is missing.
 */
function canSwitch(vehicle: VehicleDetailResponseDto): boolean {
  return vehicle.listing_state === 'online' || vehicle.listing_state === 'paused';
}

/** "Elle peut être louée": switched off, the car is paused (is_paused = true). */
function RentableSwitch({
  vehicle,
  busy,
  onChange,
}: {
  vehicle: VehicleDetailResponseDto;
  busy: boolean;
  onChange: (rentable: boolean) => void;
}) {
  const rentable = vehicle.listing_state !== 'paused';
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Elle peut être louée"
      accessibilityHint={visibility(vehicle)}
      accessibilityState={{ checked: rentable, disabled: busy, busy }}
      disabled={busy}
      onPress={() => onChange(!rentable)}
      style={styles.switchRow}
    >
      <View style={styles.switchTexts}>
        <Text style={styles.rowLabel}>Elle peut être louée</Text>
        <Text style={styles.bannerDetail}>{visibility(vehicle)}</Text>
      </View>
      <View style={[styles.track, rentable ? styles.trackOn : null]}>
        <View style={[styles.thumb, rentable ? styles.thumbOn : null]} />
      </View>
    </Pressable>
  );
}

function isUpcomingRentals(error: unknown): boolean {
  return error instanceof ApiError && error.code === VEHICLE_HAS_UPCOMING_RENTALS;
}

function DeleteRefused({
  error,
  pausing,
  onPause,
}: {
  error: unknown;
  pausing: boolean;
  onPause: () => void;
}) {
  if (!isUpcomingRentals(error)) {
    return (
      <Text accessibilityRole="alert" style={styles.error}>
        {getErrorMessage(error, VEHICLE_ERROR_MESSAGES)}
      </Text>
    );
  }
  return (
    <View accessibilityRole="alert" style={[styles.banner, styles.refused]}>
      <Text style={styles.bannerTitle}>{"Pas possible pour l'instant"}</Text>
      <Text style={styles.bannerDetail}>
        Une location est prévue avec cette voiture. Mettez-la en pause : les clients ne la verront
        plus.
      </Text>
      <Button
        label="La mettre en pause"
        variant="dark"
        loading={pausing}
        needsNetwork
        onPress={onPause}
      />
    </View>
  );
}

export function OwnerVehicleScreen({ id }: OwnerVehicleScreenProps) {
  const vehicle = useOwnerVehicle(id);
  const update = useUpdateVehicle();
  const remove = useDeleteVehicle();
  const [confirming, setConfirming] = useState(false);

  function setPaused(isPaused: boolean) {
    if (update.isPending) return;
    update.mutate({ id, data: { is_paused: isPaused } }, { onSuccess: () => remove.reset() });
  }

  function confirmDelete() {
    setConfirming(false);
    remove.mutate({ id }, { onSuccess: () => router.dismissTo('/vehicles') });
  }

  return (
    <Screen>
      <QueryState query={vehicle} skeleton="header" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(data) => (
          <View style={styles.body}>
            <Text accessibilityRole="header" style={styles.title}>
              {`${data.brand} ${data.model} · ${data.year}`}
            </Text>
            <StateBanner vehicle={data} />
            {canSwitch(data) ? (
              <RentableSwitch
                vehicle={data}
                busy={update.isPending}
                onChange={(rentable) => setPaused(!rentable)}
              />
            ) : null}
            {update.isError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {getErrorMessage(update.error, VEHICLE_ERROR_MESSAGES)}
              </Text>
            ) : null}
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
            {remove.isError ? (
              <DeleteRefused
                error={remove.error}
                pausing={update.isPending}
                onPause={() => setPaused(true)}
              />
            ) : null}
            <BottomActions>
              <Button
                label="Supprimer cette voiture"
                variant="danger"
                loading={remove.isPending}
                needsNetwork
                onPress={() => setConfirming(true)}
              />
            </BottomActions>
          </View>
        )}
      </QueryState>
      <Dialog
        visible={confirming}
        title="Supprimer cette voiture ?"
        message="Les clients ne la verront plus. Vos gains déjà reçus restent sur votre Wave."
        confirmLabel="Oui, supprimer"
        cancelLabel="Annuler"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: spacing.md },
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
  refused: { backgroundColor: colors.dangerSoft },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
  switchRow: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  switchTexts: { flex: 1, gap: spacing.xxs },
  track: {
    width: spacing.xxxl + spacing.lg,
    height: spacing.xxl + spacing.xs,
    borderRadius: radii.pill,
    padding: spacing.xxs,
    backgroundColor: colors.border,
  },
  trackOn: { backgroundColor: colors.success },
  thumb: {
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  thumbOn: { alignSelf: 'flex-end' },
});
