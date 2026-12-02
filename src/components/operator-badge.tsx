import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type {
  CreatePaymentAttemptDtoPaymentMethod,
  CreatePayoutAccountDtoOperator,
} from '@/api/generated/model';
import { Text } from '@/components/text';
import { colors } from '@/theme';

/** The four mobile money to receive, and Djamo too to pay. */
export type Operator = CreatePayoutAccountDtoOperator | CreatePaymentAttemptDtoPaymentMethod;

// The logos Shallmar gave (2/12). MTN has none yet: its yellow square with its name.
const LOGOS: Partial<Record<Operator, number>> = {
  wave: require('@/assets/operators/wave.png'),
  orange: require('@/assets/operators/orange.png'),
  moov: require('@/assets/operators/moov.png'),
  djamo: require('@/assets/operators/djamo.png'),
};

/** The logo of a mobile money (Wave, Orange Money, MTN MoMo, Moov Money, Djamo). */
export function OperatorBadge({ operator, size = 40 }: { operator: Operator; size?: number }) {
  const logo = LOGOS[operator];
  const shape = { width: size, height: size, borderRadius: size * 0.25 };
  return (
    <View accessible={false} style={[styles.badge, shape, logo ? null : styles.mtn]}>
      {logo ? (
        <Image source={logo} style={shape} contentFit="cover" />
      ) : (
        <Text style={[styles.mtnText, { fontSize: size * 0.3 }]}>MTN</Text>
      )}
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
  mtn: { backgroundColor: '#FFCC00' },
  mtnText: { fontWeight: '800', color: '#14110D' },
});
