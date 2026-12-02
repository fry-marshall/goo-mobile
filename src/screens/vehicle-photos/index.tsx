import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { VehiclePhotoItemDtoSlot } from '@/api/generated/model';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { showToast } from '@/components/toast';
import { pickPhoto } from '@/features/images/compress-image';
import { NEW_VEHICLE_STEPS } from '@/features/vehicles/new-vehicle-store';
import { PHOTO_SLOTS, useVehiclePhotoUploads } from '@/features/vehicles/use-upload-vehicle-photo';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

import { PhotoSlot } from './photo-slot';
import { Text } from '@/components/text';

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
      footer={
        mode === 'create' ? (
          <>
            <Button label="Mettre ma voiture en ligne" disabled={!allSent} onPress={putOnline} />
            <Button label="Plus tard" variant="link" onPress={openCar} />
          </>
        ) : (
          <Button label="Terminé" disabled={!allSent} onPress={() => router.back()} />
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
      ) : (
        <Text accessibilityRole="header" style={styles.title}>
          Les photos
        </Text>
      )}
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
        <Text style={styles.note}>
          Disponible tout le temps · vous pourrez fermer des jours dans Mes disponibilités
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  note: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
});
