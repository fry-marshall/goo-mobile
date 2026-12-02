import { useQueryClient } from '@tanstack/react-query';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { UserMeResponseDto } from '@/api/generated/model';
import { getUsersGetMeQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { StepHeader } from '@/components/step-header';
import { useMe } from '@/features/account/use-me';
import { useSendIdentity } from '@/features/account/use-send-identity';
import { getErrorMessage } from '@/features/errors/messages';
import { pickPhoto, type PickedImage } from '@/features/images/compress-image';
import { toUploadFile } from '@/features/images/upload-file';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import {
  NEW_VEHICLE_STEPS,
  toCreateVehicleDto,
  useNewVehicleStore,
} from '@/features/vehicles/new-vehicle-store';
import { useCreateVehicle } from '@/features/vehicles/use-create-vehicle';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

type Document = 'identity' | 'register';

/** The document still to send: the ID for an individual, the trade register for a company. */
function missingDocument(user: UserMeResponseDto): Document | null {
  if (user.role === 'professional') return user.rccm_status === 'missing' ? 'register' : null;
  return user.identity_status === 'missing' ? 'identity' : null;
}

const TITLES: Record<Document, string> = {
  identity: "Votre pièce d'identité",
  register: 'Votre registre de commerce',
};

const CAMERA = { ios: 'camera', android: 'photo_camera' } as SymbolViewProps['name'];

function PhotoButton({
  label,
  image,
  onPick,
}: {
  label: string;
  image: PickedImage | null;
  onPick: (image: PickedImage) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={image ? `${label}, photo prise` : `${label}, ajouter la photo`}
      onPress={() => {
        void pickPhoto().then((picked) => {
          if (picked) onPick(picked);
        });
      }}
      style={[styles.photo, image ? styles.photoTaken : null]}
    >
      {image ? null : (
        <SymbolView name={CAMERA} size={24} weight="medium" tintColor={colors.text} />
      )}
      <Text style={styles.photoLabel}>{label}</Text>
      <Text style={styles.photoState}>{image ? 'Photo prise ✓' : 'Prendre la photo'}</Text>
    </Pressable>
  );
}

/**
 * The ID (mandatory for an individual) or the trade register ("Plus tard" for a company, D-038),
 * only when never sent; then POST /vehicles with the draft of the 5 steps.
 */
export function NewVehicleIdentityScreen() {
  const queryClient = useQueryClient();
  const me = useMe();
  const sendIdentity = useSendIdentity();
  const createVehicle = useCreateVehicle();
  const [front, setFront] = useState<PickedImage | null>(null);
  const [back, setBack] = useState<PickedImage | null>(null);
  const [register, setRegister] = useState<PickedImage | null>(null);
  const [rccm, setRccm] = useState('');
  const autoSent = useRef(false);

  const document = me.data ? missingDocument(me.data) : undefined;

  function sendCar() {
    if (createVehicle.isPending) return;
    const body = toCreateVehicleDto(useNewVehicleStore.getState());
    if (!body) {
      router.dismissTo('/vehicles/new/car');
      return;
    }
    createVehicle.mutate(
      { data: body },
      {
        onSuccess: (vehicle) => {
          router.replace({ pathname: '/vehicles/new/photos', params: { vehicleId: vehicle.id } });
          useNewVehicleStore.getState().reset();
        },
      },
    );
  }

  function sendDocumentThenCar() {
    if (sendIdentity.isPending) return;
    const data =
      document === 'identity' && front && back
        ? {
            identity_document_front: toUploadFile(front),
            identity_document_back: toUploadFile(back),
          }
        : register
          ? { rccm_document: toUploadFile(register), ...(rccm.trim() ? { rccm: rccm.trim() } : {}) }
          : null;
    if (!data) return;
    sendIdentity.mutate(
      { data },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getUsersGetMeQueryKey() });
          sendCar();
        },
      },
    );
  }

  useEffect(() => {
    if (document !== null || autoSent.current) return;
    autoSent.current = true;
    sendCar();
  });

  const error = sendIdentity.isError
    ? getErrorMessage(sendIdentity.error)
    : createVehicle.isError
      ? getErrorMessage(createVehicle.error, VEHICLE_ERROR_MESSAGES)
      : null;
  const busy = sendIdentity.isPending || createVehicle.isPending;
  const ready = document === 'identity' ? front !== null && back !== null : register !== null;

  return (
    <QueryState query={me} skeleton="header">
      {() =>
        document ? (
          <Screen
            back={false}
            keyboardAware
            footer={
              <>
                {error ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                  </Text>
                ) : null}
                <Button
                  label="Continuer"
                  disabled={!ready}
                  loading={busy}
                  needsNetwork
                  onPress={createVehicle.isError ? sendCar : sendDocumentThenCar}
                />
                {document === 'register' ? (
                  <Button
                    label="Plus tard"
                    variant="link"
                    needsNetwork
                    disabled={busy}
                    onPress={sendCar}
                  />
                ) : null}
              </>
            }
          >
            <StepHeader
              step={NEW_VEHICLE_STEPS.length - 1}
              total={NEW_VEHICLE_STEPS.length}
              title={TITLES[document]}
              detail={
                document === 'identity'
                  ? "Recto et verso : carte d'identité, passeport ou permis. Seul GoO la voit. Les clients ne la voient jamais."
                  : 'Le numéro et la photo du registre. Seul GoO le voit. Vous pouvez aussi l’ajouter plus tard dans Mon compte.'
              }
            />
            {document === 'identity' ? (
              <View style={styles.photos}>
                <PhotoButton label="Recto" image={front} onPick={setFront} />
                <PhotoButton label="Verso" image={back} onPick={setBack} />
              </View>
            ) : (
              <View style={styles.photos}>
                <TextInput
                  accessibilityLabel="Numéro RCCM"
                  placeholder="Numéro RCCM"
                  placeholderTextColor={colors.textFaint}
                  autoCapitalize="characters"
                  value={rccm}
                  onChangeText={setRccm}
                  style={styles.input}
                />
                <PhotoButton label="Photo du registre" image={register} onPick={setRegister} />
              </View>
            )}
          </Screen>
        ) : (
          <Screen>
            {error ? (
              <>
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
                <Button label="Réessayer" variant="ghost" needsNetwork onPress={sendCar} />
                <Button label="Retour" variant="link" onPress={() => router.back()} />
              </>
            ) : (
              <Skeleton variant="header" />
            )}
          </Screen>
        )
      }
    </QueryState>
  );
}

const styles = StyleSheet.create({
  photos: { gap: spacing.md },
  photo: {
    minHeight: sizes.skeletonRow * 2,
    padding: spacing.lg,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
  },
  photoTaken: {
    borderStyle: 'solid',
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  photoLabel: { fontSize: fontSize.bodyLarge, fontWeight: '700', color: colors.text },
  photoState: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  input: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
});
