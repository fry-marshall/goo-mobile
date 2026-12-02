import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { COUNTRIES, type CountryCode } from '@/lib/phone';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type CountryPickerProps = { country: CountryCode; onChange: (country: CountryCode) => void };

export function CountryPicker({ country, onChange }: CountryPickerProps) {
  const [open, setOpen] = useState(false);
  const current = COUNTRIES.find((item) => item.code === country) ?? COUNTRIES[0];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choisir le pays"
        onPress={() => setOpen(true)}
        style={styles.trigger}
      >
        <Text style={styles.flag}>{current?.flag}</Text>
        <Text style={styles.dialCode}>{current?.dialCode}</Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {open ? (
        <Sheet title="Votre pays" onClose={() => setOpen(false)}>
          <View>
            {COUNTRIES.map((item) => (
              <Pressable
                key={item.code}
                accessibilityRole="button"
                accessibilityLabel={`${item.name} ${item.dialCode}`}
                accessibilityState={{ selected: item.code === country }}
                onPress={() => {
                  setOpen(false);
                  onChange(item.code);
                }}
                style={styles.row}
              >
                <Text style={styles.flag}>{item.flag}</Text>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.rowCode}>{item.dialCode}</Text>
                {item.code === country ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
  flag: { fontSize: fontSize.title },
  dialCode: { fontSize: fontSize.bodyLarge, fontWeight: '600', color: colors.textMuted },
  chevron: { fontSize: fontSize.small, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.button,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
  name: { flex: 1, fontSize: fontSize.bodyLarge, fontWeight: '600', color: colors.text },
  rowCode: { fontSize: fontSize.body, color: colors.textMuted },
  check: { fontSize: fontSize.title, color: colors.primary, fontWeight: '700' },
});
