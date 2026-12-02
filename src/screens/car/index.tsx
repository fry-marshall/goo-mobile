import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { returnDateTime } from '@/features/search/day-choices';
import { useSearchStore } from '@/features/search/search-store';
import { useVehiclePage } from '@/features/search/use-vehicle-page';
import { useSessionStore } from '@/features/session/session-store';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { formatAmount, formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { defaultChoice, findOffer, OfferChoice } from './offer-choice';

export type CarScreenProps = { id: string };

type Choice = { withDriver: boolean; outsideCity: boolean };

const PHOTO_HEIGHT = sizes.skeletonCard * 1.6;

export function CarScreen({ id }: CarScreenProps) {
  const startDate = useSearchStore((state) => state.startDate);
  const days = useSearchStore((state) => state.days);
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const page = useVehiclePage(id, startDate ? { startDate, days } : undefined);
  const [choice, setChoice] = useState<Choice | null>(null);

  function changeDays() {
    router.push({ pathname: '/search/when', params: { vehicleId: id } });
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <BackButton floating />
      <QueryState query={page} skeleton="header" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(vehicle) => {
          const current = choice ?? defaultChoice(vehicle.offers);
          const offer =
            findOffer(vehicle.offers, current.withDriver, current.outsideCity) ??
            findOffer(vehicle.offers, current.withDriver, false);
          const total = offer?.total_price;
          const photo = vehicle.photos[0]?.url;
          const note = vehicle.owner.average_note;

          function request() {
            if (!startDate || !offer) return;
            if (!isSignedIn) {
              router.push({ pathname: '/phone', params: { returnTo: `/cars/${id}` } });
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

          return (
            <>
              <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.photo}>
                  {photo ? (
                    <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : null}
                </View>
                <View style={styles.body}>
                  <View style={styles.titleBlock}>
                    <Text accessibilityRole="header" style={styles.name}>
                      {`${vehicle.brand} ${vehicle.model}`}
                    </Text>
                    <Text style={styles.owner}>
                      {`${vehicle.area} · chez ${vehicle.owner.display_name}`}
                      {note !== null ? <Text style={styles.note}>{` ★ ${note}`}</Text> : null}
                    </Text>
                  </View>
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
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={startDate ? 'Changer les jours' : 'Choisir les jours'}
                      onPress={changeDays}
                      style={styles.change}
                    >
                      <Text style={styles.changeText}>
                        {startDate ? 'Changer' : 'Choisir les jours'}
                      </Text>
                    </Pressable>
                  </View>
                  <OfferChoice
                    offers={vehicle.offers}
                    withDriver={current.withDriver}
                    outsideCity={current.outsideCity}
                    onChange={setChoice}
                  />
                </View>
              </ScrollView>
              <View style={styles.footer}>
                <Text style={styles.nothingNow}>Rien à payer maintenant</Text>
                {total !== undefined ? (
                  <Button label={`Demander pour ${formatAmount(total)}`} onPress={request} />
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
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.sm },
  nothingNow: { fontSize: fontSize.small, color: colors.textMuted, textAlign: 'center' },
});
