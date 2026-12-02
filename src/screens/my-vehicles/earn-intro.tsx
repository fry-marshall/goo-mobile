import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

const POINTS = [
  'Les gens près de chez vous la louent',
  'Vous choisissez le prix et les jours',
  "L'argent arrive sur votre mobile money",
] as const;

/** Before the first car (prototype « nocar »): a photo, the promise, three ticks. */
export function EarnIntro() {
  return (
    <View style={styles.container}>
      <Image
        source={require('@/assets/illustrations/earn.jpg')}
        style={styles.photo}
        contentFit="cover"
        accessible={false}
      />
      <Text accessibilityRole="header" style={styles.title}>
        {"Gagnez de l'argent avec votre voiture"}
      </Text>
      <View style={styles.points}>
        {POINTS.map((point) => (
          <View key={point} style={styles.point}>
            <Icon name="check" size={20} />
            <Text style={styles.pointText}>{point}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  photo: { height: 180, borderRadius: 20, backgroundColor: colors.neutralSoft },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: colors.text },
  points: { gap: 10 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pointText: { flex: 1, fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
});
