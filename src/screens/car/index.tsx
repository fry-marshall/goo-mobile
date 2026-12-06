import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { showToast } from '@/components/toast';
import { useMe } from '@/features/account/use-me';
import { getErrorMessage } from '@/features/errors/messages';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';
import { missingDocument, toCreateRentalDto } from '@/features/rentals/rental-request';
import { useRequestRental } from '@/features/rentals/use-request-rental';
import { returnDateTime } from '@/features/search/day-choices';
import { useSearchStore } from '@/features/search/search-store';
import { useVehiclePage } from '@/features/search/use-vehicle-page';
import { useSessionStore } from '@/features/session/session-store';
import { TRANSMISSION_LABELS, VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useIsMyVehicle } from '@/features/vehicles/use-my-vehicles';
import { formatAmount, formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { chosenOffer, driverOf, OfferChoice, type OfferPick } from './offer-choice';
import { Text } from '@/components/text';

export type CarScreenProps = { id: string };

const PHOTO_HEIGHT = sizes.skeletonCard * 1.6;

/** All the photos of the car, one per screen width, swiped sideways, with « 2 / 4 ». */
function Photos({ urls }: { urls: readonly string[] }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  if (urls.length === 0) return <View style={styles.photo} />;
  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
        }
      >
        {urls.map((url, i) => (
          <Image
            key={url}
            accessibilityLabel={`Photo ${i + 1} sur ${urls.length}`}
            source={url}
            style={[styles.photo, { width }]}
            contentFit="cover"
          />
        ))}
      </ScrollView>
      {urls.length > 1 ? (
        <View style={styles.counter}>
          <Text style={styles.counterText}>{`${index + 1} / ${urls.length}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.spec}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

export function CarScreen({ id }: CarScreenProps) {
  const refreshControl = usePullToRefresh();
  const startDate = useSearchStore((state) => state.startDate);
  const days = useSearchStore((state) => state.days);
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const page = useVehiclePage(id, startDate ? { startDate, days } : undefined);
  const [choice, setChoice] = useState<OfferPick>({ withDriver: null, outsideCity: null });
  const me = useMe(isSignedIn);
  const identityOffered = usePreferencesStore((state) => state.identityOffered);
  const requestRental = useRequestRental();
  const inMyVehicles = useIsMyVehicle(id, isSignedIn);

  function changeDays() {
    router.push({ pathname: '/search/when', params: { vehicleId: id } });
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <BackButton floating />
      <QueryState query={page} skeleton="header" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(vehicle) => {
          // The API gives listing_state to the owner only: the page knows at once that the car
          // is theirs, without waiting for « Mes voitures » (no « Demander » first, Shallmar 6/12).
          const isMine = isSignedIn && (vehicle.listing_state !== undefined || inMyVehicles);
          const offer = chosenOffer(vehicle.offers, choice);
          const total = offer?.total_price;
          const lowest = Math.min(...vehicle.offers.map((item) => item.daily_price));
          const missing =
            driverOf(vehicle.offers, choice) === null
              ? 'Choisissez qui conduit'
              : 'Dites si vous sortez de la ville';
          const note = vehicle.owner.average_note;

          function request() {
            if (!startDate || !offer) return;
            if (!isSignedIn) {
              router.push({ pathname: '/phone', params: { returnTo: `/cars/${id}` } });
              return;
            }
            const draft = {
              vehicleId: id,
              startDate,
              days,
              withDriver: offer.with_driver,
              outsideCity: offer.is_outside_city,
            };
            // No document to offer: the request leaves from here, the button turning.
            if (me.data && (identityOffered || missingDocument(me.data) === null)) {
              requestRental.mutate(
                { data: toCreateRentalDto(draft) },
                {
                  onSuccess: () => {
                    showToast('Demande envoyée');
                    router.dismissTo('/');
                  },
                },
              );
              return;
            }
            router.push({
              pathname: '/request/identity',
              params: {
                vehicleId: id,
                startDate,
                days: String(days),
                withDriver: String(offer.with_driver),
                outsideCity: String(offer.is_outside_city),
              },
            });
          }

          const error = requestRental.isError
            ? getErrorMessage(requestRental.error, RENTAL_ERROR_MESSAGES)
            : null;

          return (
            <>
              <ScrollView
                refreshControl={refreshControl}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
              >
                <Photos urls={vehicle.photos.map((photo) => photo.url)} />
                <View style={styles.body}>
                  <View style={styles.titleBlock}>
                    <Text accessibilityRole="header" style={styles.name}>
                      {`${vehicle.brand} ${vehicle.model}`}
                    </Text>
                    <Text style={styles.owner}>
                      {`${vehicle.area} · chez ${vehicle.owner.display_name}`}
                      {note !== null ? <Text style={styles.note}>{` ★ ${note}`}</Text> : null}
                    </Text>
                    {offer ? (
                      <Text
                        style={styles.daily}
                      >{`${formatAmount(offer.daily_price)} / jour`}</Text>
                    ) : vehicle.offers.length > 0 ? (
                      <Text style={styles.daily}>{`Dès ${formatAmount(lowest)} / jour`}</Text>
                    ) : null}
                  </View>
                  <View style={[styles.card, styles.specs]}>
                    <Spec label="Année" value={String(vehicle.year)} />
                    <Spec label="Boîte" value={TRANSMISSION_LABELS[vehicle.transmission]} />
                    <Spec label="Places" value={String(vehicle.nb_seats)} />
                    <Spec label="Type" value={VEHICLE_TYPE_LABELS[vehicle.vehicle_type]} />
                  </View>
                  {isMine ? null : (
                    <>
                      <View style={styles.card}>
                        {startDate ? (
                          <>
                            <View style={styles.row}>
                              <Text style={styles.rowLabel}>Vous la prenez</Text>
                              <Text style={styles.rowValue}>{formatDateTime(startDate)}</Text>
                            </View>
                            <View style={styles.row}>
                              <Text style={styles.rowLabel}>Vous la rendez</Text>
                              <Text style={styles.rowValue}>
                                {formatDateTime(returnDateTime(startDate, days))}
                              </Text>
                            </View>
                          </>
                        ) : (
                          <Text style={styles.noDays}>Quels jours voulez-vous la louer ?</Text>
                        )}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={startDate ? 'Changer les dates' : 'Choisir les jours'}
                          onPress={changeDays}
                          style={styles.change}
                        >
                          <Text style={styles.changeText}>
                            {startDate ? 'Changer les dates' : 'Choisir les jours'}
                          </Text>
                        </Pressable>
                      </View>
                      <OfferChoice
                        offers={vehicle.offers}
                        withDriver={choice.withDriver}
                        outsideCity={choice.outsideCity}
                        onChange={setChoice}
                      />
                    </>
                  )}
                </View>
              </ScrollView>
              <View style={styles.footer}>
                {error ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                  </Text>
                ) : null}
                {isMine ? (
                  <>
                    <Text style={styles.missing}>
                      {"C'est votre voiture : vous ne pouvez pas la louer."}
                    </Text>
                    <Button
                      label="Voir ma voiture"
                      variant="dark"
                      onPress={() => router.push({ pathname: '/vehicles/[id]', params: { id } })}
                    />
                  </>
                ) : startDate && total === undefined ? (
                  <>
                    <Text style={styles.missing}>{missing}</Text>
                    <Button label="Demander" disabled onPress={request} />
                  </>
                ) : total !== undefined ? (
                  <Button
                    label={`Demander pour ${formatAmount(total)}`}
                    loading={requestRental.isPending || page.isPlaceholderData}
                    needsNetwork={isSignedIn}
                    onPress={request}
                  />
                ) : (
                  <Button label="Choisir les jours" onPress={changeDays} />
                )}
              </View>
            </>
          );
        }}
      </QueryState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xl },
  photo: { height: PHOTO_HEIGHT, backgroundColor: colors.neutralSoft },
  body: { padding: spacing.xl, gap: spacing.lg },
  titleBlock: { gap: spacing.xs },
  name: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  owner: {
    fontSize: fontSize.bodyLarge,
    lineHeight: lineHeight.bodyLarge,
    color: colors.textSecondary,
  },
  note: { color: colors.primaryStrong, fontWeight: '700' },
  daily: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  counter: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  counterText: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  specs: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  spec: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  specLabel: { fontSize: fontSize.caption, color: colors.textMuted },
  specValue: {
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rowLabel: { fontSize: fontSize.body, color: colors.textMuted },
  rowValue: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  change: { alignSelf: 'flex-start', minHeight: sizes.touchTarget, justifyContent: 'center' },
  changeText: { fontSize: fontSize.body, fontWeight: '600', color: colors.link },
  error: { fontSize: fontSize.small, color: colors.danger, textAlign: 'center' },
  missing: { fontSize: fontSize.small, color: colors.textMuted, textAlign: 'center' },
  noDays: { fontSize: fontSize.body, color: colors.textSecondary },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
});
