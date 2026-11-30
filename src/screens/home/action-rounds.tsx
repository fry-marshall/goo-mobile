import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { openGooWhatsApp } from '@/lib/links';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';

export type ActionRoundsProps = {
  isSignedIn: boolean;
  rentalsCount: number;
  /** "Louer" is left out while the banner already says "Trouver une voiture". */
  showRent?: boolean;
  hasVehicles?: boolean;
};

type Round = { label: string; icon: string; count?: number; onPress: () => void };

const go = (href: Href) => () => router.push(href);

function rounds({ isSignedIn, rentalsCount, showRent, hasVehicles }: ActionRoundsProps): Round[] {
  const rent: Round = { label: 'Louer', icon: '⌕', onPress: go('/search/when') };
  const quiz: Round = { label: 'Code de la route', icon: '⚠', onPress: go('/quiz') };
  const help: Round = { label: 'Aide', icon: '?', onPress: () => void openGooWhatsApp() };
  const list: Round[] = showRent ? [rent] : [];
  if (!isSignedIn) {
    return [...list, { label: 'Se connecter', icon: '☺', onPress: go('/phone') }, quiz, help];
  }
  return [
    ...list,
    { label: 'Locations', icon: '☰', count: rentalsCount, onPress: go('/rentals') },
    { label: 'Mes voitures', icon: '⛟', onPress: go('/vehicles') },
    ...(hasVehicles ? [{ label: 'Mes gains', icon: '₣', onPress: go('/earnings') }] : []),
    quiz,
    help,
  ];
}

export function ActionRounds(props: ActionRoundsProps) {
  return (
    <View style={styles.row}>
      {rounds(props).map((round) => {
        const count = round.count ?? 0;
        return (
          <Pressable
            key={round.label}
            accessibilityRole="button"
            accessibilityLabel={count > 0 ? `${round.label}, ${count} à faire` : round.label}
            onPress={round.onPress}
            style={styles.round}
          >
            <View style={styles.circle}>
              <Text style={styles.icon}>{round.icon}</Text>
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
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'center' },
  round: { width: sizes.round + spacing.xxl, alignItems: 'center', gap: spacing.xs },
  circle: {
    width: sizes.round,
    height: sizes.round,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: fontSize.title, color: colors.primaryStrong },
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
