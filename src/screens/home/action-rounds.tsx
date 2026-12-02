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
    icon: { ios: 'exclamationmark.triangle.fill', android: 'warning' } as SymbolViewProps['name'],
    onPress: go('/quiz'),
  };
  const help: Round = {
    label: 'Aide',
    icon: { ios: 'questionmark.bubble.fill', android: 'help' } as SymbolViewProps['name'],
    onPress: () => void openGooWhatsApp(),
  };
  const list: Round[] = showRent ? [rent] : [];
  if (!isSignedIn) {
    return [
      ...list,
      {
        label: 'Se connecter',
        icon: { ios: 'person.fill', android: 'person' } as SymbolViewProps['name'],
        onPress: go('/phone'),
      },
      quiz,
      help,
    ];
  }
  return [
    ...list,
    {
      label: 'Locations',
      icon: { ios: 'calendar', android: 'calendar_month' } as SymbolViewProps['name'],
      count: rentalsCount,
      onPress: go('/rentals'),
    },
    {
      label: 'Mes voitures',
      icon: { ios: 'car.fill', android: 'directions_car' } as SymbolViewProps['name'],
      onPress: go('/vehicles'),
    },
    ...(hasVehicles
      ? [
          {
            label: 'Mes gains',
            icon: { ios: 'banknote.fill', android: 'payments' } as SymbolViewProps['name'],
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
        <SymbolView name={round.icon} size={sizes.round / 2} tintColor={colors.primaryStrong} />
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
  round: { flex: 1, alignItems: 'center', gap: spacing.xs },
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
    top: -spacing.xxs,
    right: -spacing.xxs,
    minWidth: spacing.xl,
    height: spacing.xl,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.inkInverse },
  label: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text, textAlign: 'center' },
});
