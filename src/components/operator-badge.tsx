import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type {
  CreatePaymentAttemptDtoPaymentMethod,
  CreatePayoutAccountDtoOperator,
} from '@/api/generated/model';
import { colors } from '@/theme';

/** The four mobile money to receive, and Djamo too to pay. */
export type Operator = CreatePayoutAccountDtoOperator | CreatePaymentAttemptDtoPaymentMethod;

// The logos Shallmar gave (2/12).
const LOGOS: Record<Operator, number> = {
  wave: require('@/assets/operators/wave.png'),
  orange: require('@/assets/operators/orange.png'),
  moov: require('@/assets/operators/moov.png'),
  djamo: require('@/assets/operators/djamo.png'),
  mtn: require('@/assets/operators/mtn.png'),
};

/** The logo of a mobile money (Wave, Orange Money, MTN MoMo, Moov Money, Djamo). */
export function OperatorBadge({ operator, size = 40 }: { operator: Operator; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size * 0.25 };
  return (
    <View accessible={false} style={[styles.badge, shape]}>
      <Image source={LOGOS[operator]} style={shape} contentFit="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
