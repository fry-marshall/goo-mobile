import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { HomeRental, RentalGroups } from '@/features/home/rental-groups';
import { formatDateTime, formatSignedAmount } from '@/lib/format';
import { colors, fontSize, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RentalSectionsProps = { groups: RentalGroups };

// Prototype: a black arrow going out when the user pays, a green one coming in when he earns.
const ARROW_OUT = require('@/assets/icons/arrow-out.svg');
const ARROW_IN = require('@/assets/icons/arrow-in.svg');
const ARROW_IN_BACKGROUND = '#0A7A2A';
const PHOTO = 40;

const SECTIONS: { key: keyof RentalGroups; title: string }[] = [
  { key: 'toDo', title: 'À faire' },
  { key: 'upcoming', title: 'À venir' },
  { key: 'done', title: 'Terminées' },
];

type RowView = { sentence: string; state: string; amount: number; href: Href; tone: string };

// Prototype: the state under each row is coloured, red when it is the user's move.
const TO_ACT = '#B3261E';
const WAITING = colors.link;
const PAID = colors.received;

const RENTER_TONES: Record<string, string> = {
  pending: WAITING,
  approved: TO_ACT,
  paid: PAID,
  in_progress: WAITING,
};

const OWNER_TONES: Record<string, string> = {
  pending: TO_ACT,
  approved: WAITING,
  paid: PAID,
  in_progress: PAID,
};

const RENTER_STATES: Record<string, string> = {
  pending: 'En attente',
  approved: 'À payer',
  in_progress: 'En cours',
  completed: 'Terminée',
};

const OWNER_STATES: Record<string, string> = {
  pending: 'À répondre',
  approved: 'Attend le paiement',
  paid: 'Payée',
  in_progress: 'En cours',
  completed: 'Terminée',
};

function describe(item: HomeRental): RowView {
  const { vehicle } = item.rental;
  if (item.side === 'renter') {
    const { rental } = item;
    return {
      sentence: `Vous louez la ${vehicle.brand} ${vehicle.model}`,
      state:
        rental.status === 'paid'
          ? `Payée · ${formatDateTime(rental.start_date)}`
          : (RENTER_STATES[rental.status] ?? ''),
      amount: -rental.total_price,
      href: `/rentals/${rental.id}` as Href,
      tone: RENTER_TONES[rental.status] ?? colors.textMuted,
    };
  }
  const { rental } = item;
  if (rental.status === 'pending') {
    return {
      sentence: `1 demande pour votre ${vehicle.model}`,
      state: OWNER_STATES.pending ?? '',
      amount: rental.owner_amount,
      href: '/requests',
      tone: TO_ACT,
    };
  }
  return {
    sentence: `${rental.renter.display_name} loue votre ${vehicle.model}`,
    state: OWNER_STATES[rental.status] ?? '',
    amount: rental.owner_amount,
    href: `/owner-rentals/${rental.id}` as Href,
    tone: OWNER_TONES[rental.status] ?? colors.textMuted,
  };
}

function RentalRow({ item }: { item: HomeRental }) {
  const view = describe(item);
  const incoming = view.amount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${view.sentence}, ${view.state}`}
      onPress={() => router.push(view.href)}
      style={styles.row}
    >
      <View style={styles.photoBox}>
        <Image
          source={item.rental.vehicle.main_photo ?? undefined}
          style={styles.photo}
          contentFit="cover"
          accessible={false}
        />
        <View style={[styles.arrow, incoming ? styles.arrowIn : styles.arrowOut]}>
          <Image
            source={incoming ? ARROW_IN : ARROW_OUT}
            style={styles.arrowIcon}
            contentFit="contain"
            accessible={false}
          />
        </View>
      </View>
      <View style={styles.texts}>
        <Text style={styles.sentence} numberOfLines={1}>
          {view.sentence}
        </Text>
        <Text style={[styles.state, { color: view.tone }]}>{view.state}</Text>
      </View>
      <Text style={[styles.amount, incoming && styles.amountIn]}>
        {formatSignedAmount(view.amount)}
      </Text>
    </Pressable>
  );
}

/** The rentals of the home screen: "À faire", "À venir", "Terminées". */
export function RentalSections({ groups }: RentalSectionsProps) {
  return (
    <View style={styles.container}>
      {SECTIONS.filter(({ key }) => groups[key].length > 0).map(({ key, title }) => (
        <View key={key} style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {groups[key].map((item) => (
            <RentalRow key={`${item.side}-${item.rental.id}`} item={item} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  section: {},
  // Prototype: section title 18 bold, 14 px above.
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: 14,
    marginBottom: 2,
  },
  // Prototype: rows 14 px high padding, 14 px gap, a line under each.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  photoBox: { width: PHOTO, height: PHOTO },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    backgroundColor: colors.neutralSoft,
  },
  arrow: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowOut: { backgroundColor: colors.ink },
  arrowIn: { backgroundColor: ARROW_IN_BACKGROUND },
  arrowIcon: { width: 11, height: 11 },
  amount: {
    fontSize: fontSize.sub,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  amountIn: { color: colors.received },
  texts: { flex: 1, gap: spacing.xxs },
  // Prototype: title 15 bold, state 14 semi-bold.
  sentence: { fontSize: fontSize.sub, fontWeight: '700', color: colors.text },
  state: { fontSize: fontSize.small, fontWeight: '600', color: colors.textMuted },
});
