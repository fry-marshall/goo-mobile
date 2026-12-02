import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type NumberPadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
};

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
] as const;

/** The keypad of the app, for phone numbers and codes. */
export function NumberPad({ onDigit, onDelete, disabled = false }: NumberPadProps) {
  return (
    <View style={styles.pad}>
      {ROWS.map((row) => (
        <View key={row.join('-')} style={styles.row}>
          {row.map((key) => {
            if (key === '') return <View key="empty" style={[styles.key, styles.empty]} />;
            const isDelete = key === 'delete';
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={isDelete ? 'Effacer' : key}
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={() => (isDelete ? onDelete() : onDigit(key))}
                style={({ pressed }) => [styles.key, pressed && !disabled ? styles.pressed : null]}
              >
                <Text style={[styles.label, disabled && styles.labelDisabled]}>
                  {isDelete ? '⌫' : key}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  // Grey tiles of the prototype; the empty place has none.
  key: {
    flex: 1,
    height: 60,
    borderRadius: radii.lg,
    backgroundColor: colors.keypad,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { backgroundColor: 'transparent' },
  pressed: { backgroundColor: colors.keypadPressed },
  label: { fontSize: 26, fontWeight: '600', color: colors.text },
  labelDisabled: { color: colors.textFaint },
});
