import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { UpdateUserDto, UserMeResponseDto } from '@/api/generated/model';
import { getUsersGetMeQueryKey } from '@/api/generated/users/users';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useMe } from '@/features/account/use-me';
import { useSendIdentity } from '@/features/account/use-send-identity';
import { getErrorMessage } from '@/features/errors/messages';
import { pickAndCompressImage, type PickedImage } from '@/features/images/compress-image';
import { toUploadFile } from '@/features/images/upload-file';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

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
      accessibilityLabel={image ? `${label}, photo prise` : `${label}, prendre la photo`}
      onPress={() => {
        void pickAndCompressImage('camera').then((picked) => {
          if (picked) onPick(picked);
        });
      }}
      style={[styles.photo, image ? styles.photoTaken : null]}
    >
      <Text style={styles.photoLabel}>{label}</Text>
      <Text style={styles.photoState}>{image ? 'Photo prise ✓' : 'Prendre la photo'}</Text>
    </Pressable>
  );
}

/** Front and back of the ID: both are needed. */
function useIdentityForm() {
  const [front, setFront] = useState<PickedImage | null>(null);
  const [back, setBack] = useState<PickedImage | null>(null);
  const build = (): UpdateUserDto | null =>
    front && back
      ? {
          identity_document_front: toUploadFile(front),
          identity_document_back: toUploadFile(back),
        }
      : null;
  const fields = (
    <>
      <PhotoButton label="Recto" image={front} onPick={setFront} />
      <PhotoButton label="Verso" image={back} onPick={setBack} />
    </>
  );
  return { ready: front !== null && back !== null, build, fields };
}

/** RCCM number and photo of the register: each one is optional, one is enough (D-014). */
function useRegisterForm() {
  const [rccm, setRccm] = useState('');
  const [register, setRegister] = useState<PickedImage | null>(null);
  const number = rccm.trim();
  const build = (): UpdateUserDto | null =>
    number || register
      ? {
          ...(number ? { rccm: number } : {}),
          ...(register ? { rccm_document: toUploadFile(register) } : {}),
        }
      : null;
  const fields = (
    <>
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
    </>
  );
  return { ready: number !== '' || register !== null, build, fields };
}

type DocumentFormState = { ready: boolean; build: () => UpdateUserDto | null; fields: ReactNode };

function DocumentForm({ user, form }: { user: UserMeResponseDto; form: DocumentFormState }) {
  const queryClient = useQueryClient();
  const sendIdentity = useSendIdentity();
  const isCompany = user.role === 'professional';

  function send() {
    const data = form.build();
    if (!data || sendIdentity.isPending) return;
    sendIdentity.mutate(
      { data },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getUsersGetMeQueryKey() });
          showToast(isCompany ? 'Registre envoyé' : 'Pièce envoyée');
          if (router.canGoBack()) router.back();
          else router.replace('/account');
        },
      },
    );
  }

  return (
    <Screen
      keyboardAware
      footer={
        <>
          {sendIdentity.isError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(sendIdentity.error, ACCOUNT_ERROR_MESSAGES)}
            </Text>
          ) : null}
          <Button
            label="Envoyer"
            disabled={!form.ready}
            loading={sendIdentity.isPending}
            needsNetwork
            onPress={send}
          />
        </>
      }
    >
      <BackButton />
      <Text accessibilityRole="header" style={styles.title}>
        {isCompany ? 'Votre registre de commerce' : "Votre pièce d'identité"}
      </Text>
      <Text style={styles.lead}>
        {isCompany
          ? 'Le numéro RCCM, la photo du registre, ou les deux. Seul GoO les voit. Les clients ne les voient jamais.'
          : "Recto et verso : carte d'identité, passeport ou permis. Seul GoO la voit. Les clients ne la voient jamais."}
      </Text>
      <View style={styles.fields}>{form.fields}</View>
    </Screen>
  );
}

function IdentityForm({ user }: { user: UserMeResponseDto }) {
  return <DocumentForm user={user} form={useIdentityForm()} />;
}

function RegisterForm({ user }: { user: UserMeResponseDto }) {
  return <DocumentForm user={user} form={useRegisterForm()} />;
}

export function IdentityScreen() {
  const me = useMe();
  return (
    <QueryState query={me} skeleton="header">
      {(user) =>
        user.role === 'professional' ? <RegisterForm user={user} /> : <IdentityForm user={user} />
      }
    </QueryState>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  lead: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  fields: { gap: spacing.md },
  photo: {
    minHeight: sizes.skeletonRow * 2,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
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
