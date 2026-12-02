import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fontSize, lineHeight, radii, sizes } from '@/theme';
import { Text } from '@/components/text';

export type AvatarProps = { name: string; onPress?: () => void };

function initialOf(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase('fr-FR');
}

/** The first letter of the first name (or company name) in an orange circle. */
export function Avatar({ name, onPress }: AvatarProps) {
  const initial = <Text style={styles.initial}>{initialOf(name)}</Text>;
  if (!onPress) {
    return (
      <View accessible={false} style={styles.circle}>
        {initial}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Mon compte"
      onPress={onPress}
      style={styles.circle}
    >
      {initial}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: sizes.round,
    height: sizes.round,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  initial: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
});
