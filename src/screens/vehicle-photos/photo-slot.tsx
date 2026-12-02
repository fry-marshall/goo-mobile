import { Image } from 'expo-image';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { VehiclePhotoItemDtoSlot } from '@/api/generated/model';
import { PHOTO_SLOT_LABELS } from '@/features/vehicles/labels';
import type { PhotoUploadStatus } from '@/features/vehicles/use-upload-vehicle-photo';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PhotoSlotProps = {
  slot: VehiclePhotoItemDtoSlot;
  url: string | undefined;
  status: PhotoUploadStatus;
  onPick: (slot: VehiclePhotoItemDtoSlot) => void;
};

const STATUS_TEXT: Record<PhotoUploadStatus, string> = {
  empty: 'Ajouter',
  waiting: 'En attente',
  sending: 'Envoi…',
  sent: 'Envoyée',
  failed: 'Pas envoyée, on réessaie dès que le réseau revient',
};

const SHOT_BORDER = '#D3CEC6';

const CAMERA = { ios: 'camera', android: 'photo_camera' } as SymbolViewProps['name'];

export function PhotoSlot({ slot, url, status, onPick }: PhotoSlotProps) {
  const label = PHOTO_SLOT_LABELS[slot];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${STATUS_TEXT[status]}`}
      accessibilityState={{ busy: status === 'sending' }}
      onPress={() => onPick(slot)}
      style={[styles.slot, status === 'failed' ? styles.failed : null]}
    >
      {url ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : null}
      {!url && status === 'empty' ? (
        <View style={styles.empty}>
          <SymbolView name={CAMERA} size={34} weight="regular" tintColor={colors.textSecondary} />
          <Text style={styles.emptyLabel}>{label}</Text>
        </View>
      ) : (
        <View style={styles.caption}>
          <Text style={styles.label}>{label}</Text>
          <View style={styles.state}>
            {status === 'sending' ? <ActivityIndicator color={colors.ink} /> : null}
            <Text style={styles.status}>{STATUS_TEXT[status]}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Prototype « .shot »: 170 px high, radius 20, 2 px dashes #D3CEC6, icon 34, label 16.
  slot: {
    flexBasis: '47%',
    flexGrow: 1,
    height: 170,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: SHOT_BORDER,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  emptyLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.textSecondary },
  failed: { borderColor: colors.danger, borderStyle: 'solid' },
  caption: { padding: spacing.sm, gap: spacing.xxs, backgroundColor: colors.surface },
  label: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  state: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  status: { fontSize: fontSize.caption, lineHeight: lineHeight.caption, color: colors.textMuted },
});
