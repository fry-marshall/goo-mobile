import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type EarnIntroProps = { onAddVehicle: () => void };

const POINTS = [
  'Vous fixez votre prix par jour.',
  'Vous choisissez les jours où elle est libre.',
  'GoO envoie votre argent sur votre numéro après chaque location.',
] as const;

export function EarnIntro({ onAddVehicle }: EarnIntroProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {"Gagnez de l'argent avec votre voiture"}
      </Text>
      {POINTS.map((point) => (
        <Text key={point} style={styles.point}>
          {`• ${point}`}
        </Text>
      ))}
      <Button label="Ajouter ma voiture" onPress={onAddVehicle} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md, paddingVertical: spacing.lg },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  point: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
});
