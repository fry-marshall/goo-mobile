import { Pressable, StyleSheet, View } from 'react-native';

import type { CreatePayoutAccountDtoOperator } from '@/api/generated/model';
import { OperatorBadge } from '@/components/operator-badge';
import { Text } from '@/components/text';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { colors, spacing } from '@/theme';

const OPERATORS = Object.entries(PAYOUT_OPERATOR_LABELS) as [
  CreatePayoutAccountDtoOperator,
  string,
][];

/** The four mobile money, two by two, each with its colored square. */
export function OperatorChoices({
  value,
  onChange,
}: {
  value: CreatePayoutAccountDtoOperator | null;
  onChange: (operator: CreatePayoutAccountDtoOperator) => void;
}) {
  return (
    <View style={styles.choices}>
      {OPERATORS.map(([operator, label]) => {
        const selected = value === operator;
        return (
          <Pressable
            key={operator}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onChange(operator)}
            style={[styles.choice, selected ? styles.choiceOn : null]}
          >
            <OperatorBadge operator={operator} size={36} />
            <Text style={styles.label} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    flexBasis: '47%',
    flexGrow: 1,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
  },
  choiceOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  label: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
});
