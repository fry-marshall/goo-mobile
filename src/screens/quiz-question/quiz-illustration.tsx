import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { QuizIllustration, QuizVisual } from '@/features/quiz/questions';
import { ROAD_SIGNS } from '@/features/quiz/road-signs';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

const SYMBOLS: Record<QuizIllustration, string> = {
  stop: 'STOP',
  trafficLight: '🚦',
  seatBelt: '🔒',
  phone: '📵',
  danger: '⚠️',
  alcohol: '🍺',
  child: '🧒',
  pedestrian: '🚶',
  rain: '🌧️',
  night: '🌙',
  car: '🚗',
  moto: '🏍️',
  police: '🚓',
  papers: '📄',
  tired: '😴',
};

export function QuizIllustrationView({ illustration }: { illustration: QuizIllustration }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.base, illustration === 'stop' ? styles.stop : styles.sign]}
    >
      <Text style={[styles.symbol, illustration === 'stop' ? styles.stopText : null]}>
        {SYMBOLS[illustration]}
      </Text>
    </View>
  );
}

/** The real road sign of the question, or the drawing of a rule. */
export function QuizVisualView({ visual }: { visual: QuizVisual }) {
  if ('illustration' in visual) return <QuizIllustrationView illustration={visual.illustration} />;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.frame}>
      <Image source={ROAD_SIGNS[visual.sign]} style={styles.roadSign} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    width: sizes.round * 2,
    height: sizes.round * 2,
    borderRadius: radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    padding: spacing.sm,
  },
  stop: { backgroundColor: colors.danger },
  sign: { backgroundColor: colors.primarySoft },
  symbol: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  stopText: { color: colors.inkInverse },
  frame: {
    alignSelf: 'center',
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  roadSign: { width: 132, height: 132 },
});
