import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { HomePanel } from '@/screens/home/home-panel';
import { colors, fontSize, lineHeight } from '@/theme';

export type HomeHeaderProps = {
  area: string | null;
  hasLocation: boolean;
  onAskLocation: () => void;
  /** The account round, top right of the panel (signed in). */
  avatar?: ReactNode;
  /** The status bar height: the panel runs under it. */
  topInset?: number;
};

/** The white panel on top: where the cars are and « Trouver une voiture » (no counter, 2/12). */
export function HomeHeader({
  area,
  hasLocation,
  onAskLocation,
  avatar,
  topInset,
}: HomeHeaderProps) {
  return (
    <HomePanel avatar={avatar} topInset={topInset}>
      <View style={styles.center}>
        <Text style={styles.kicker}>
          {hasLocation ? 'Des voitures près de vous' : 'Des voitures à Abidjan'}
        </Text>
        {hasLocation && area ? <Text style={styles.area}>{area}</Text> : null}
        {hasLocation ? null : (
          <Button label="Voir les plus proches de moi" variant="link" onPress={onAskLocation} />
        )}
      </View>
      <Button label="Trouver une voiture" onPress={() => router.push('/search/when')} />
    </HomePanel>
  );
}

// Prototype « .hc »: centred, 6 px apart; « .hk » 16 px semibold, « .hs » 15 px.
const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 6 },
  kicker: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  area: {
    fontSize: fontSize.sub,
    lineHeight: lineHeight.sub,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
