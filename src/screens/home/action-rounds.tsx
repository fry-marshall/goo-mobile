import { router, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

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
  icon: SymbolViewProps['name'];
  count?: number;
  onPress: () => void;
};

const go = (href: Href) => () => router.push(href);

function rounds({ isSignedIn, rentalsCount, showRent, hasVehicles }: ActionRoundsProps): Round[] {
  const rent: Round = {
    label: 'Louer',
    icon: { ios: 'magnifyingglass', android: 'search' } as SymbolViewProps['name'],
    onPress: go('/search/when'),
  };
  const quiz: Round = {
    label: 'Code de la route',
    icon: { ios: 'exclamationmark.triangle', android: 'warning' } as SymbolViewProps['name'],
    onPress: go('/quiz'),
  };
  const help: Round = {
    label: 'Aide',
    icon: { ios: 'bubble.left', android: 'chat_bubble' } as SymbolViewProps['name'],
    onPress: () => void openGooWhatsApp(),
  };
  const list: Round[] = showRent ? [rent] : [];
  if (!isSignedIn) {
    return [
      ...list,
      {
        label: 'Se connecter',
        icon: { ios: 'person', android: 'person' } as SymbolViewProps['name'],
        onPress: go('/phone'),
      },
      quiz,
      help,
    ];
  }
  return [
    ...list,
    {
      label: 'Mes voitures',
      icon: { ios: 'car', android: 'directions_car' } as SymbolViewProps['name'],
      onPress: go('/vehicles'),
    },
    {
      label: 'Locations',
      icon: { ios: 'list.bullet', android: 'list' } as SymbolViewProps['name'],
      count: rentalsCount,
      onPress: go('/rentals'),
    },
    ...(hasVehicles
      ? [
          {
            label: 'Mes gains',
            icon: { ios: 'creditcard', android: 'credit_card' } as SymbolViewProps['name'],
            onPress: go('/earnings'),
          },
        ]
      : []),
    quiz,
    help,
  ];
}

/** Up to 5 rounds on one line; more go on two even lines (3 + 3), never one alone. */
function lines(list: Round[]): Round[][] {
  if (list.length <= 5) return [list];
  const half = Math.ceil(list.length / 2);
  return [list.slice(0, half), list.slice(half)];
}

export function ActionRounds(props: ActionRoundsProps) {
  const all = lines(rounds(props));
  const perLine = all[0]?.length ?? 0;
  return (
    <View style={styles.card}>
      {all.map((line, index) => (
        <View key={index} style={styles.row}>
          {line.map((round) => (
            <RoundButton key={round.label} round={round} />
          ))}
          {/* Empty places keep the rounds of a shorter line under those above. */}
          {Array.from({ length: perLine - line.length }, (_, i) => (
            <View key={`empty-${i}`} style={styles.round} />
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
        <SymbolView name={round.icon} size={30} weight="medium" tintColor={colors.primaryStrong} />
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
  round: { flex: 1, alignItems: 'center', gap: 6 },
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
