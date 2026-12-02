import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes } from '@/theme';

export type BadgeIconProps = { name: SymbolViewProps['name']; accessibilityLabel?: string };

/** The big round icon on top of the permission screens: SF Symbols on iOS, Material on Android. */
export function BadgeIcon({ name, accessibilityLabel }: BadgeIconProps) {
  return (
    <View style={styles.badge} accessibilityLabel={accessibilityLabel}>
      <SymbolView name={name} size={sizes.round} tintColor={colors.primaryStrong} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: sizes.round * 2,
    height: sizes.round * 2,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
