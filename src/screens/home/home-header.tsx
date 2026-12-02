import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

export type HomeHeaderProps = {
  freeCount: number | undefined;
  area: string | null;
  hasLocation: boolean;
  onAskLocation: () => void;
};

/** The free cars card: the count of the API, around the phone or the Abidjan centre. */
export function HomeHeader({ freeCount, area, hasLocation, onAskLocation }: HomeHeaderProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>
        {hasLocation ? 'Voitures libres près de vous' : 'Voitures libres à Abidjan'}
      </Text>
      <Text style={styles.count}>{freeCount === undefined ? '…' : String(freeCount)}</Text>
      {hasLocation && area ? <Text style={styles.area}>{area}</Text> : null}
      {hasLocation ? null : (
        <Button label="Voir les plus proches de moi" variant="link" onPress={onAskLocation} />
      )}
      <Button label="Trouver une voiture" onPress={() => router.push('/search/when')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, alignItems: 'center' },
  kicker: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  count: {
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  area: { fontSize: fontSize.body, color: colors.textMuted, textAlign: 'center' },
});
