import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import type { HomeBannerContent } from '@/features/home/home-banner';
import { useReturnCar } from '@/features/rentals/use-update-rental-status';
import { formatAmount, formatDateTime, formatShortDate } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

type RentalBanner = Exclude<HomeBannerContent, { kind: 'freeCars' }>;

export type HomeBannerProps = { banner: RentalBanner; otherRentalsCount: number };

type BannerView = {
  kicker: string;
  big?: string;
  lines: string[];
  action?: { label: string; href: Href };
  /** "J'ai rendu la voiture" completes the rental before the rating (MOB-7). */
  returnCarId?: string;
};

function carName(vehicle: { brand: string; model: string }): string {
  return `${vehicle.brand} ${vehicle.model}`;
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
        lines: [
          formatDateTime(banner.rental.start_date),
          `${carName(banner.rental.vehicle)} · chez ${banner.rental.owner.display_name}, ${banner.rental.vehicle.area}`,
        ],
        action: { label: 'Montrer mon code', href: `/rentals/${banner.rental.id}/code` as Href },
      };
    case 'inProgress': {
      const { rental } = banner;
      if ('renter' in rental) {
        return {
          kicker: `${rental.renter.display_name} a votre voiture`,
          big: `Retour ${formatShortDate(rental.end_date)}`,
          lines: [carName(rental.vehicle)],
          action: { label: 'La voiture est rendue', href: `/owner-rentals/${rental.id}` as Href },
        };
      }
      return {
        kicker: 'Bonne route · à rendre',
        lines: [
          formatDateTime(rental.end_date),
          `${carName(rental.vehicle)} · chez ${rental.owner.display_name}`,
        ],
        returnCarId: rental.id,
      };
    }
    case 'requestSent':
      return {
        kicker: 'Demande envoyée',
        lines: [
          carName(banner.rental.vehicle),
          `${formatShortDate(banner.rental.start_date)} → ${formatShortDate(banner.rental.end_date)}`,
          'En attente de réponse du propriétaire',
        ],
      };
  }
}

function ReturnCarButton({ rentalId }: { rentalId: string }) {
  const { returnCar, isPending } = useReturnCar(rentalId);
  return (
    <Button label="J'ai rendu la voiture" needsNetwork loading={isPending} onPress={returnCar} />
  );
}

/** The most urgent thing of the signed-in user, then "+ N autres locations · Voir". */
export function HomeBanner({ banner, otherRentalsCount }: HomeBannerProps) {
  const view = describe(banner);
  const action = view.action;
  const others =
    otherRentalsCount > 1
      ? `+ ${otherRentalsCount} autres locations`
      : `+ ${otherRentalsCount} autre location`;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.kicker}>{view.kicker}</Text>
        {view.big ? <Text style={styles.big}>{view.big}</Text> : null}
        {view.lines.map((line) => (
          <Text key={line} style={styles.line}>
            {line}
          </Text>
        ))}
      </View>
      {action ? <Button label={action.label} onPress={() => router.push(action.href)} /> : null}
      {view.returnCarId ? <ReturnCarButton rentalId={view.returnCarId} /> : null}
      {otherRentalsCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${others} · Voir`}
          onPress={() => router.push('/rentals')}
          style={styles.others}
        >
          <Text style={styles.othersText}>{others}</Text>
          <Text style={styles.othersLink}>Voir</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  card: { gap: spacing.xs },
  kicker: { fontSize: fontSize.body, fontWeight: '600', color: colors.textSecondary },
  big: {
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    fontWeight: '700',
    color: colors.text,
  },
  line: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textMuted },
  others: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  othersText: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  othersLink: { fontSize: fontSize.body, fontWeight: '700', color: colors.link },
});
