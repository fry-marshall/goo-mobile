import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, sizes } from '@/theme';
import { Text } from '@/components/text';

export type AvatarProps = {
  name: string;
  onPress?: () => void;
  /** The big orange one on top of « Mon compte ». */
  large?: boolean;
};

function initialOf(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase('fr-FR');
}

/** The first letter of the first name (or company name) in a grey circle. */
export function Avatar({ name, onPress, large = false }: AvatarProps) {
  const initial = (
    <Text style={[styles.initial, large ? styles.largeInitial : null]}>{initialOf(name)}</Text>
  );
  const circle = [styles.circle, large ? styles.large : null];
  if (!onPress) {
    return (
      <View accessible={false} style={circle}>
        {initial}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Mon compte"
      onPress={onPress}
      style={circle}
    >
      {initial}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.avatar,
  },
  large: { width: 72, height: 72, backgroundColor: colors.avatarLarge },
  largeInitial: { fontSize: 30, lineHeight: 36 },
  initial: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.text,
  },
});
