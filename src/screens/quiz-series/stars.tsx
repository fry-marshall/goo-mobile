import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

/** Three dots, the first `stars` in orange, as on the result screen. */
export function Stars({ stars, size = 12 }: { stars: number; size?: number }) {
  return (
    <View style={[styles.row, { gap: size >= 16 ? spacing.sm : spacing.xxs + 1 }]}>
      {[0, 1, 2].map((position) => (
        <View
          key={position}
          style={[
            { width: size, height: size, borderRadius: size / 2 },
            position < stars ? styles.on : styles.off,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  on: { backgroundColor: colors.primary },
  off: { backgroundColor: colors.border },
});
