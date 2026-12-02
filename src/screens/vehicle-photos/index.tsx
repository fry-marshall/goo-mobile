import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import type { VehiclePhotoItemDtoSlot } from '@/api/generated/model';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { showToast } from '@/components/toast';
import { pickPhoto } from '@/features/images/compress-image';
import { NEW_VEHICLE_STEPS } from '@/features/vehicles/new-vehicle-store';
import { PHOTO_SLOTS, useVehiclePhotoUploads } from '@/features/vehicles/use-upload-vehicle-photo';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';

import { PhotoSlot } from './photo-slot';
import { Text } from '@/components/text';

const CALENDAR = { ios: 'calendar', android: 'calendar_month' } as SymbolViewProps['name'];

export type VehiclePhotosScreenProps = { vehicleId: string; mode: 'create' | 'edit' };

export function VehiclePhotosScreen({ vehicleId, mode }: VehiclePhotosScreenProps) {
  const { uploads, allSent, add } = useVehiclePhotoUploads(vehicleId);

  async function pick(slot: VehiclePhotoItemDtoSlot) {
    const image = await pickPhoto();
    if (image) add(slot, image);
  }

  function openCar() {
    router.replace({ pathname: '/vehicles/[id]', params: { id: vehicleId } });
  }

  function putOnline() {
    showToast('Envoyée ! GoO la vérifie');
    openCar();
  }

  return (
    <Screen
      back={mode !== 'create'}
      title={mode === 'edit' ? 'Les photos' : undefined}
      footer={
        mode === 'create' ? (
          <>
            <Button label="Mettre ma voiture en ligne" disabled={!allSent} onPress={putOnline} />
            <Button label="Plus tard" variant="link" onPress={openCar} />
          </>
        ) : (
          <Button label="Enregistrer" disabled={!allSent} onPress={() => router.back()} />
        )
      }
    >
      {mode === 'create' ? (
        <StepHeader
          step={NEW_VEHICLE_STEPS.length}
          total={NEW_VEHICLE_STEPS.length}
          title="Les photos"
          detail="Devant, derrière, côté et intérieur. Sans photos, les clients ne voient pas la voiture."
        />
      ) : null}
      <View style={styles.grid}>
        {PHOTO_SLOTS.map((slot) => (
          <PhotoSlot
            key={slot}
            slot={slot}
            url={uploads[slot].uri}
            status={uploads[slot].status}
            onPick={(picked) => void pick(picked)}
          />
        ))}
      </View>
      {mode === 'create' ? (
        <View style={styles.note}>
          <SymbolView name={CALENDAR} size={18} weight="medium" tintColor={colors.success} />
          <View style={styles.noteTexts}>
            <Text style={styles.noteTitle}>Disponible tout le temps</Text>
            <Text style={styles.noteText}>
              Vous pourrez fermer des jours quand vous voulez, dans « Mes disponibilités ».
            </Text>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.successSoft,
  },
  noteTexts: { flex: 1, gap: spacing.xxs },
  noteTitle: { fontSize: fontSize.small, fontWeight: '700', color: colors.success },
  noteText: {
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
});
