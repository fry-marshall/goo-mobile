import { StyleSheet, View } from 'react-native';

import type { QuizIllustration } from '@/features/quiz/questions';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

const SYMBOLS: Record<QuizIllustration, string> = {
  stop: 'STOP',
  trafficLight: '●',
  seatBelt: '⛓',
  phone: '📵',
  danger: '⚠',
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
});
