import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { openGooWhatsApp } from '@/lib/links';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ActionRoundsProps = {
  isSignedIn: boolean;
  rentalsCount: number;
  /** "Louer" is left out while the banner already says "Trouver une voiture". */
  showRent?: boolean;
  hasVehicles?: boolean;
};

type Round = {
  label: string;
  icon: IconName;
  count?: number;
  onPress: () => void;
};

const go = (href: Href) => () => router.push(href);

export function rounds({
  isSignedIn,
  rentalsCount,
  showRent,
  hasVehicles,
}: ActionRoundsProps): Round[] {
  const rent: Round = {
    label: 'Louer',
    icon: 'search' as IconName,
    onPress: go('/search/when'),
  };
  const quiz: Round = {
    label: 'Code de la route',
    icon: 'road' as IconName,
    onPress: go('/quiz'),
  };
  const help: Round = {
    label: 'Aide',
    icon: 'help' as IconName,
    onPress: () => void openGooWhatsApp(),
  };
  const list: Round[] = showRent ? [rent] : [];
  if (!isSignedIn) {
    return [
      ...list,
      {
        label: 'Se connecter',
        icon: 'user' as IconName,
        onPress: go('/phone'),
      },
      quiz,
      help,
    ];
  }
  const cars: Round = { label: 'Mes voitures', icon: 'car' as IconName, onPress: go('/vehicles') };
  const rentals: Round = {
    label: 'Locations',
    icon: 'list' as IconName,
    count: rentalsCount,
    onPress: go('/rentals'),
  };
  // Prototype: an owner sees « Mes voitures » first, then « Mes gains »; a renter « Locations » first.
  if (!hasVehicles) return [...list, rentals, cars, quiz, help];
  return [
    ...list,
    cars,
    rentals,
    { label: 'Mes gains', icon: 'wallet' as IconName, onPress: go('/earnings') },
    quiz,
    help,
  ];
}

/** Prototype « .acts »: 4 rounds per line, each a quarter wide (6 rounds → 4 + 2). */
const PER_LINE = 4;

export function lines<T>(list: T[]): T[][] {
  const all: T[][] = [];
  for (let i = 0; i < list.length; i += PER_LINE) all.push(list.slice(i, i + PER_LINE));
  return all;
}

export function ActionRounds(props: ActionRoundsProps) {
  const all = lines(rounds(props));
  // Fewer than 4 rounds: one centred line. Otherwise a short last line starts on the left.
  const centred = all.length === 1 && (all[0]?.length ?? 0) < PER_LINE;
  return (
    <View style={styles.card}>
      {all.map((line, index) => (
        <View key={index} style={[styles.row, centred && styles.centred]}>
          {line.map((round) => (
            <RoundButton key={round.label} round={round} />
          ))}
        </View>
      ))}
    </View>
  );
}

function RoundButton({ round }: { round: Round }) {
  const count = round.count ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${round.label}, ${count} à faire` : round.label}
      onPress={round.onPress}
      style={styles.round}
    >
      <View style={styles.circle}>
        <Icon name={round.icon} size={30} />
        {count > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{String(count)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {round.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row' },
  centred: { justifyContent: 'center' },
  round: { width: '25%', alignItems: 'center', gap: 6 },
  circle: {
    width: sizes.round,
    height: sizes.round,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -spacing.xs,
    right: -6,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.inkInverse },
  label: {
    fontSize: 13,
    lineHeight: 15,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
});
