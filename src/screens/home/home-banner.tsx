import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import type { AnyRental, HomeBannerContent } from '@/features/home/home-banner';
import { useReturnCar } from '@/features/rentals/use-update-rental-status';
import { formatAmount, formatDateTime, formatShortDate } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

type RentalBanner = Exclude<HomeBannerContent, { kind: 'freeCars' }>;

export type HomeBannerProps = {
  banner: RentalBanner;
  otherRentalsCount: number;
  /** The rentals going on that the banner does not show (« + N autres locations »). */
  others?: AnyRental[];
  /** The account round, top right of the panel. */
  avatar?: ReactNode;
  /** The status bar height: the panel runs under it, as in the prototype. */
  topInset?: number;
};

type BannerView = {
  kicker: string;
  /** The amount or the count, 44 px. */
  big?: string;
  /** A date or a car name, 28 px. */
  mid?: string;
  lines: string[];
  /** The last line in brown, as « En attente de réponse du propriétaire ». */
  note?: string;
  action?: { label: string; href: Href };
  /** "J'ai rendu la voiture" completes the rental before the rating (MOB-7). */
  returnCarId?: string;
};

function carName(vehicle: { brand: string; model: string }): string {
  return `${vehicle.brand} ${vehicle.model}`;
}

const OTHER_STATES: Partial<Record<AnyRental['status'], string>> = {
  approved: 'à payer',
  pending: 'en attente',
  paid: 'payée',
  in_progress: 'en cours',
};

/** "Prado · payée, Classe C · en attente" */
function othersLine(others: AnyRental[]): string {
  return others
    .map((rental) => `${rental.vehicle.model} · ${OTHER_STATES[rental.status] ?? ''}`)
    .join(', ');
}

function describe(banner: RentalBanner): BannerView {
  switch (banner.kind) {
    case 'keysToday':
      return {
        kicker: "Remise des clés aujourd'hui",
        big: banner.renterName ?? undefined,
        lines: [`${carName(banner.rental.vehicle)} · ${formatDateTime(banner.rental.start_date)}`],
        action: {
          label: 'Le client est là',
          href: `/owner-rentals/${banner.rental.id}/handover` as Href,
        },
      };
    case 'toAnswer':
      return {
        kicker: banner.count > 1 ? 'Demandes de location' : 'Demande de location',
        big: String(banner.count),
        lines: [`Jusqu'à ${formatAmount(banner.ownerAmountTotal)} pour vous`],
        action: { label: 'Répondre', href: '/requests' },
      };
    case 'toPay':
      return {
        kicker: `${banner.rental.owner.display_name} a dit oui · à payer`,
        big: formatAmount(banner.rental.total_price),
        lines: [`${carName(banner.rental.vehicle)} · ${formatDateTime(banner.rental.start_date)}`],
        action: { label: 'Payer', href: `/rentals/${banner.rental.id}/pay` as Href },
      };
    case 'paid':
      return {
        kicker: 'Prochaine location',
        mid: formatDateTime(banner.rental.start_date),
        lines: [
          `${carName(banner.rental.vehicle)} · chez ${banner.rental.owner.display_name}, ${banner.rental.vehicle.area}`,
        ],
        action: { label: 'Montrer mon code', href: `/rentals/${banner.rental.id}/code` as Href },
      };
    case 'inProgress': {
      const { rental } = banner;
      if ('renter' in rental) {
        return {
          kicker: `${rental.renter.display_name} a votre voiture`,
          mid: `Retour ${formatShortDate(rental.end_date)}`,
          lines: [carName(rental.vehicle)],
          action: { label: 'La voiture est rendue', href: `/owner-rentals/${rental.id}` as Href },
        };
      }
      return {
        kicker: 'Bonne route · à rendre',
        mid: formatDateTime(rental.end_date),
        lines: [`${carName(rental.vehicle)} · chez ${rental.owner.display_name}`],
        returnCarId: rental.id,
      };
    }
    case 'requestSent':
      return {
        kicker: 'Demande envoyée',
        mid: carName(banner.rental.vehicle),
        lines: [
          `${formatShortDate(banner.rental.start_date)} → ${formatShortDate(banner.rental.end_date)}`,
        ],
        note: 'En attente de réponse du propriétaire',
      };
  }
}

function ReturnCarButton({ rentalId }: { rentalId: string }) {
  const { returnCar, isPending } = useReturnCar(rentalId);
  return (
    <Button label="J'ai rendu la voiture" needsNetwork loading={isPending} onPress={returnCar} />
  );
}

/**
 * The white panel on top of the home screen (prototype « .head »): the most urgent thing of
 * the signed-in user, centred, its button, then "+ N autres locations · Voir".
 */
export function HomeBanner({
  banner,
  otherRentalsCount,
  others = [],
  avatar,
  topInset = 0,
}: HomeBannerProps) {
  const view = describe(banner);
  const action = view.action;
  const count =
    otherRentalsCount > 1
      ? `+ ${otherRentalsCount} autres locations`
      : `+ ${otherRentalsCount} autre location`;
  const sub = othersLine(others);

  return (
    <View style={[styles.panel, { paddingTop: topInset + PANEL_TOP }]}>
      {avatar ? <View style={styles.avatarRow}>{avatar}</View> : null}
      <View style={styles.center}>
        <Text style={styles.kicker}>{view.kicker}</Text>
        {view.big ? <Text style={styles.big}>{view.big}</Text> : null}
        {view.mid ? <Text style={styles.mid}>{view.mid}</Text> : null}
        {view.lines.map((line) => (
          <Text key={line} style={styles.line}>
            {line}
          </Text>
        ))}
        {view.note ? <Text style={[styles.line, styles.note]}>{view.note}</Text> : null}
      </View>
      {action ? <Button label={action.label} onPress={() => router.push(action.href)} /> : null}
      {view.returnCarId ? <ReturnCarButton rentalId={view.returnCarId} /> : null}
      {otherRentalsCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${count} · Voir`}
          onPress={() => router.push('/rentals')}
          style={styles.others}
        >
          {others.length > 0 ? (
            <View style={styles.photos}>
              {others.slice(0, 3).map((rental) => (
                <Image
                  key={rental.id}
                  source={rental.vehicle.main_photo ?? undefined}
                  style={styles.photo}
                  contentFit="cover"
                  accessible={false}
                />
              ))}
            </View>
          ) : null}
          <View style={styles.othersTexts}>
            <Text style={styles.othersCount}>{count}</Text>
            {sub ? (
              <Text style={styles.othersSub} numberOfLines={1}>
                {sub}
              </Text>
            ) : null}
          </View>
          <Text style={styles.othersLink}>Voir</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Prototype « .head »: padding 10 px 20 px 22 px, 16 px between the blocks.
const PANEL_TOP = 10;
const PHOTO = 30;

const styles = StyleSheet.create({
  panel: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: 22,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: radii.head,
    borderBottomRightRadius: radii.head,
    boxShadow: '0px 6px 24px rgba(20, 17, 13, 0.06)',
  },
  avatarRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: -18 },
  center: { alignItems: 'center', gap: 6 },
  kicker: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  big: {
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    fontWeight: '700',
    letterSpacing: -1.32,
    color: colors.text,
    textAlign: 'center',
  },
  mid: {
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  line: {
    fontSize: fontSize.sub,
    lineHeight: lineHeight.sub,
    color: colors.textMuted,
    textAlign: 'center',
  },
  note: { color: colors.link, fontWeight: '600' },
  others: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: sizes.touchTarget,
    marginTop: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.neutralWarm,
  },
  photos: { flexDirection: 'row' },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    borderWidth: 2,
    borderColor: colors.neutralWarm,
    marginRight: -8,
    backgroundColor: colors.border,
  },
  othersTexts: { flex: 1, minWidth: 0, paddingLeft: spacing.sm },
  othersCount: { fontSize: fontSize.small, fontWeight: '700', color: colors.text },
  othersSub: { fontSize: fontSize.caption, color: colors.textMuted },
  othersLink: { fontSize: fontSize.small, fontWeight: '700', color: colors.link },
});
