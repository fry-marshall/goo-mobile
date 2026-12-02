import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors } from '@/theme';

/**
 * A photo to take (prototype « .shot »): dashed with a camera, then beige with a green tick once
 * taken. The photo itself shows faintly behind, so the user sees which one it is.
 */
export function ShotTile({
  label,
  uri,
  onPress,
  height = 150,
}: {
  label: string;
  uri: string | null;
  onPress: () => void;
  height?: number;
}) {
  const taken = uri !== null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={taken ? `${label}, photo prise` : `${label}, ajouter la photo`}
      onPress={onPress}
      style={[styles.tile, { height }, taken ? styles.taken : null]}
    >
      {taken ? <Image source={{ uri }} style={styles.photo} contentFit="cover" /> : null}
      <Icon name={taken ? 'check' : 'camera'} size={34} />
      <Text style={[styles.label, taken ? styles.labelTaken : null]}>{label}</Text>
    </Pressable>
  );
}

/** « Seul GoO la voit… » under the photos. */
export function PrivateNote({ text }: { text: string }) {
  return (
    <View style={styles.note}>
      <Icon name="lock" size={20} />
      <Text style={styles.noteText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D3CEC6',
    backgroundColor: colors.surface,
  },
  taken: { borderWidth: 0, backgroundColor: '#EFE9E1' },
  photo: { ...StyleSheet.absoluteFill, opacity: 0.18 },
  label: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
  labelTaken: { color: colors.text },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.avatar,
  },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
