import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type HomeHeaderProps = {
  area: string | null;
  hasLocation: boolean;
  onAskLocation: () => void;
};

/** The card on top: where the cars are and « Trouver une voiture ». */
export function HomeHeader({ area, hasLocation, onAskLocation }: HomeHeaderProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>
        {hasLocation ? 'Des voitures près de vous' : 'Des voitures à Abidjan'}
      </Text>
      {hasLocation && area ? <Text style={styles.area}>{area}</Text> : null}
      {hasLocation ? null : (
        <Button label="Voir les plus proches de moi" variant="link" onPress={onAskLocation} />
      )}
      <Button label="Trouver une voiture" onPress={() => router.push('/search/when')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    alignItems: 'stretch',
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  kicker: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  area: { fontSize: fontSize.body, color: colors.textMuted, textAlign: 'center' },
});
