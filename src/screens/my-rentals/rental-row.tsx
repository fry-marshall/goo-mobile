import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';
import type { RentalPill } from '@/features/rentals/rental-filters';
import { useIsOnline } from '@/features/network/use-is-online';
import { daysLabel } from '@/features/search/day-choices';
import { formatAmount, formatShortDate } from '@/lib/format';
import { colors } from '@/theme';
import { Text } from '@/components/text';

export type RentalRowProps = {
  rental: RentalAsRenterItemDto | RentalAsOwnerItemDto;
  pill: Exclude<RentalPill, 'all'>;
  state: string;
  onPress: (id: string) => void;
  onPay?: (id: string) => void;
  last?: boolean;
};

const TO_ACT = '#B3261E';
const RECEIVED_ROUND = '#DDF0E4';

/** The owner's rows: what needs them now in red, what waits in brown, what is paid in green. */
const OWNER_COLORS: Partial<Record<RentalPill, string>> = {
  toAnswer: TO_ACT,
  keysToHand: TO_ACT,
  pending: colors.link,
  inProgress: colors.link,
  upcoming: colors.received,
};

function isOwnerRental(
  rental: RentalAsRenterItemDto | RentalAsOwnerItemDto,
): rental is RentalAsOwnerItemDto {
  return 'renter' in rental;
}

/**
 * A row of « Mes locations » (prototype « hist »): the car photo (mine) or a green arrow
 * (received), "Toyota RAV4 · 2 jours", "Le 17 déc." or its state, the amount, and a small
 * « Payer » on the right when it is to pay.
 */
export function RentalRow({ rental, pill, state, onPress, onPay, last = false }: RentalRowProps) {
  const isOnline = useIsOnline();
  const { vehicle } = rental;
  const owner = isOwnerRental(rental);
  const title = owner
    ? `${rental.renter.display_name} loue votre ${vehicle.model}`
    : `${vehicle.brand} ${vehicle.model} · ${daysLabel(rental.days)}`;
  const sub = owner
    ? pill === 'pending'
      ? `${rental.renter.display_name} va payer`
      : state
    : pill === 'past'
      ? state
      : `Le ${formatShortDate(rental.start_date)}`;
  // A refused or cancelled rental brought nothing: its amount stays grey, without "+".
  const earned = owner && (pill !== 'past' || rental.status === 'completed');
  const subColor = owner ? (OWNER_COLORS[pill] ?? colors.textMuted) : colors.textMuted;
  const amount = earned
    ? `+${formatAmount(rental.owner_amount)}`
    : owner
      ? formatAmount(rental.owner_amount)
      : `−${formatAmount(rental.total_price)}`;

  return (
    <View style={[styles.container, !last && styles.separated]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sub === state ? `${title}, ${sub}` : `${title}, ${sub}, ${state}`}
        onPress={() => onPress(rental.id)}
        style={styles.row}
      >
        {owner ? (
          <View style={styles.round}>
            <Image
              source={require('@/assets/icons/arrow-in.svg')}
              style={styles.arrow}
              tintColor="#0A7A2A"
              accessible={false}
            />
          </View>
        ) : (
          <Image
            source={vehicle.main_photo ?? undefined}
            style={styles.photo}
            contentFit="cover"
            accessible={false}
          />
        )}
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.sub, { color: subColor }]} numberOfLines={1}>
            {sub}
          </Text>
        </View>
        <Text style={[styles.amount, earned && styles.received, owner && !earned && styles.lost]}>
          {amount}
        </Text>
      </Pressable>
      {onPay ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Payer"
          accessibilityState={{ disabled: !isOnline }}
          disabled={!isOnline}
          onPress={() => onPay(rental.id)}
          style={({ pressed }) => [
            styles.pay,
            !isOnline && styles.payDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.payLabel}>Payer</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  separated: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  row: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  // Prototype: 48 × 40, radius 10 for my cars; a round 40 for the received ones.
  photo: { width: 48, height: 40, borderRadius: 10, backgroundColor: colors.neutralSoft },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: RECEIVED_ROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { width: 16, height: 16 },
  texts: { flex: 1, minWidth: 0 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 14, fontWeight: '600' },
  amount: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  received: { color: colors.received },
  lost: { color: colors.textMuted },
  // Prototype « .btn » made small: auto width, 38 high, 15 px, radius 12.
  pay: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  payLabel: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
