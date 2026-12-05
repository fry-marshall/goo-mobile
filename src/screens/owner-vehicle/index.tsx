import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/fetcher';

import type { VehicleDetailResponseDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { QueryState } from '@/components/query-state';
import { Icon, type IconName } from '@/components/icon';
import { showToast } from '@/components/toast';
import {
  LISTING_STATE_LABELS,
  PAYOUT_OPERATOR_LABELS,
  TRANSMISSION_LABELS,
} from '@/features/vehicles/labels';
import { formatAmount } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { getErrorMessage } from '@/features/errors/messages';
import { VEHICLE_ERROR_MESSAGES, VEHICLE_HAS_UPCOMING_RENTALS } from '@/features/vehicles/messages';
import { useDeleteVehicle } from '@/features/vehicles/use-delete-vehicle';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { useUpdateVehicle } from '@/features/vehicles/use-update-vehicle';
import { colors, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type OwnerVehicleScreenProps = { id: string };

const WEEKDAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function priceLines(vehicle: VehicleDetailResponseDto): { label: string; value: string }[] {
  return [...vehicle.offers]
    .sort((a, b) => Number(a.is_outside_city) - Number(b.is_outside_city))
    .map((offer) => ({
      label: `${offer.with_driver ? 'Avec chauffeur' : 'Sans chauffeur'}${
        offer.is_outside_city ? ' · hors de la ville' : ''
      }`,
      value: formatAmount(offer.daily_price),
    }));
}

function availabilitySummary(vehicle: VehicleDetailResponseDto): string {
  const weekdays = vehicle.closed_weekdays ?? [];
  const days = vehicle.closed_days ?? [];
  if (weekdays.length === 0 && days.length === 0) return 'Disponible tout le temps';
  const parts: string[] = [];
  if (weekdays.length > 0) {
    parts.push(`Fermée le ${weekdays.map((day) => WEEKDAY_NAMES[day]).join(', ')}`);
  }
  if (days.length > 0)
    parts.push(days.length === 1 ? '1 jour fermé' : `${days.length} jours fermés`);
  return parts.join(' · ');
}

type EditRow = {
  label: string;
  icon: IconName;
  detail?: string;
  detailColor?: string;
  lines?: { label: string; value: string }[];
  href: Href;
};

function rows(vehicle: VehicleDetailResponseDto): readonly EditRow[] {
  const { id } = vehicle;
  const photos = vehicle.photos.length;
  const payout = vehicle.payout_account;
  return [
    {
      label: 'Les prix par jour',
      icon: 'menu-tag',
      lines: priceLines(vehicle),
      href: { pathname: '/vehicles/[id]/price', params: { id } },
    },
    {
      label: 'Mes disponibilités',
      icon: 'menu-calendar',
      detail: availabilitySummary(vehicle),
      href: { pathname: '/vehicles/[id]/availability', params: { id } },
    },
    {
      label: 'Photos',
      icon: 'menu-camera',
      detail: photos < 4 ? 'Photos à ajouter' : `${photos} photos`,
      detailColor: photos < 4 ? colors.danger : undefined,
      href: { pathname: '/vehicles/[id]/photos', params: { id } },
    },
    {
      label: 'La voiture',
      icon: 'menu-car',
      detail: `${vehicle.year} · ${TRANSMISSION_LABELS[vehicle.transmission]} · ${vehicle.nb_seats} places`,
      href: { pathname: '/vehicles/[id]/details', params: { id } },
    },
    {
      label: 'Où la récupérer',
      icon: 'menu-pin',
      detail: vehicle.location ?? vehicle.area,
      href: { pathname: '/vehicles/[id]/location', params: { id } },
    },
    {
      label: 'Gains envoyés sur',
      icon: 'menu-phone',
      detail: payout
        ? `${PAYOUT_OPERATOR_LABELS[payout.operator]} · ${formatPhone(payout.phone)}`
        : 'À choisir',
      href: { pathname: '/vehicles/[id]/payout', params: { id } },
    },
  ];
}

/**
 * A plain Pressable: under `<Link asChild>`, the style function was dropped, so the icon, the
 * texts and « Changer » were stacked instead of side by side (Shallmar, 3/12).
 */
function EditRowView({ row, last }: { row: EditRow; last: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.label}, changer`}
      onPress={() => router.push(row.href)}
      style={({ pressed }) => [styles.row, last ? null : styles.rowLine, pressed && styles.pressed]}
    >
      <View style={styles.tile}>
        <Icon name={row.icon} size={22} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={styles.rowLabel}>{row.label}</Text>
        {row.lines?.map((line) => (
          <View key={line.label} style={styles.priceLine}>
            <Text style={styles.rowDetail}>{line.label}</Text>
            <Text style={styles.priceValue}>{line.value}</Text>
          </View>
        ))}
        {row.detail ? (
          <Text style={[styles.rowDetail, row.detailColor ? { color: row.detailColor } : null]}>
            {row.detail}
          </Text>
        ) : null}
      </View>
      <Text style={styles.rowAction}>Changer</Text>
    </Pressable>
  );
}

/** What the owner must know about the state of the car (D-008). */
function StateBanner({ vehicle }: { vehicle: VehicleDetailResponseDto }) {
  if (vehicle.listing_state === 'in_review') {
    return (
      <View style={[styles.banner, styles.review, styles.bannerRow]}>
        <Icon name="clock" size={24} />
        <View style={styles.bannerTexts}>
          <Text style={[styles.bannerTitle, styles.reviewTitle]}>GoO vérifie votre voiture</Text>
          <Text style={styles.bannerDetail}>
            En général moins de 24 h. Les clients la verront ensuite.
          </Text>
        </View>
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
  // Online or paused: the switch below already says it.
  if (!vehicle.listing_state || canSwitch(vehicle)) return null;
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
      style={[styles.switchRow, rentable ? styles.switchRowOn : null]}
    >
      <View style={styles.switchTexts}>
        <Text style={styles.switchTitle}>{rentable ? 'Elle peut être louée' : 'En pause'}</Text>
        <Text style={styles.bannerDetail}>
          {rentable ? visibility(vehicle) : 'Personne ne peut la demander'}
        </Text>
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
  const refreshControl = usePullToRefresh();
  const vehicle = useOwnerVehicle(id);
  const update = useUpdateVehicle();
  const remove = useDeleteVehicle();
  const [confirming, setConfirming] = useState(false);

  function setPaused(isPaused: boolean) {
    if (update.isPending) return;
    update.mutate({ id, data: { is_paused: isPaused } }, { onSuccess: () => remove.reset() });
  }

  function confirmDelete() {
    remove.mutate(
      { id },
      {
        onSuccess: () => {
          setConfirming(false);
          showToast('Voiture supprimée');
          router.dismissTo('/vehicles');
        },
        onError: () => setConfirming(false),
      },
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <BackButton floating />
      <QueryState query={vehicle} skeleton="vehicle" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(data) => (
          <ScrollView
            refreshControl={refreshControl}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <Image
              source={data.photos[0]?.url}
              style={styles.photo}
              contentFit="cover"
              accessible={false}
            />
            <View style={styles.body}>
              <Text accessibilityRole="header" style={styles.title}>
                {`${data.brand} ${data.model} ${data.year}`}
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
              <View>
                {rows(data).map((row, index, all) => (
                  <EditRowView key={row.label} row={row} last={index === all.length - 1} />
                ))}
              </View>
              {remove.isError ? (
                <DeleteRefused
                  error={remove.error}
                  pausing={update.isPending}
                  onPause={() => setPaused(true)}
                />
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Supprimer cette voiture"
                accessibilityState={{ busy: remove.isPending, disabled: remove.isPending }}
                disabled={remove.isPending}
                onPress={() => setConfirming(true)}
                style={styles.delete}
              >
                <Text style={styles.deleteText}>Supprimer cette voiture</Text>
              </Pressable>
            </View>
          </ScrollView>
        )}
      </QueryState>
      <Dialog
        visible={confirming}
        title="Supprimer cette voiture ?"
        message="Les clients ne la verront plus. Vos gains déjà reçus restent sur votre Wave."
        confirmLabel="Oui, supprimer"
        cancelLabel="Annuler"
        destructive
        confirmLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing.xxl },
  photo: { height: 260, backgroundColor: colors.neutralSoft },
  body: { paddingTop: spacing.xl, paddingHorizontal: spacing.xl, gap: 6 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: colors.text },
  banner: {
    marginTop: 10,
    gap: spacing.xs,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.neutralSoft,
  },
  bannerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  bannerTexts: { flex: 1, gap: 2 },
  review: { backgroundColor: '#FFF1DC' },
  reviewTitle: { color: '#5B3000' },
  bannerTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  bannerDetail: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: spacing.lg },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  pressed: { opacity: 0.6 },
  tile: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.iconTile,
  },
  rowTexts: { flex: 1 },
  rowLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  rowDetail: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  priceLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  priceValue: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.text },
  rowAction: { fontSize: 15, fontWeight: '700', color: colors.link },
  refused: { backgroundColor: colors.dangerSoft },
  error: { fontSize: 14, lineHeight: 20, color: colors.danger },
  delete: {
    marginTop: 18,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { fontSize: 16, fontWeight: '700', color: colors.danger },
  switchRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.neutralSoft,
  },
  switchRowOn: { backgroundColor: '#EEF8F1' },
  switchTexts: { flex: 1, gap: 2 },
  switchTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.text },
  track: { width: 64, height: 38, borderRadius: 19, padding: 4, backgroundColor: '#D9D6D0' },
  trackOn: { backgroundColor: colors.success },
  thumb: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface },
  thumbOn: { alignSelf: 'flex-end' },
});
