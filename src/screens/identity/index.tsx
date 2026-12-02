import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { UpdateUserDto, UserMeResponseDto } from '@/api/generated/model';
import { getUsersGetMeQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { PrivateNote, ShotTile } from '@/components/shot-tile';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useMe } from '@/features/account/use-me';
import { useSendIdentity } from '@/features/account/use-send-identity';
import { getErrorMessage } from '@/features/errors/messages';
import { pickPhoto, type PickedImage } from '@/features/images/compress-image';
import { toUploadFile } from '@/features/images/upload-file';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

function take(onPick: (image: PickedImage) => void) {
  return () => {
    void pickPhoto().then((picked) => {
      if (picked) onPick(picked);
    });
  };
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
      <View style={styles.shots}>
        <ShotTile label="Recto" uri={front?.uri ?? null} onPress={take(setFront)} />
        <ShotTile label="Verso" uri={back?.uri ?? null} onPress={take(setBack)} />
      </View>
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
      <View style={styles.shots}>
        <ShotTile
          label="Photo du registre"
          uri={register?.uri ?? null}
          onPress={take(setRegister)}
        />
      </View>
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
      <Text accessibilityRole="header" style={styles.title}>
        {isCompany ? 'Votre registre de commerce' : "Votre pièce d'identité"}
      </Text>
      <Text style={styles.lead}>
        {isCompany
          ? 'Le numéro RCCM, la photo du registre, ou les deux.'
          : "Carte d'identité, passeport ou permis. Les deux côtés."}
      </Text>
      <View style={styles.fields}>{form.fields}</View>
      <PrivateNote
        text={
          isCompany
            ? 'Seul GoO le voit, pour vérifier votre entreprise. Les clients ne le voient jamais. À faire une seule fois.'
            : 'Seul GoO la voit, pour vérifier votre compte. Les clients ne la voient jamais. À faire une seule fois.'
        }
      />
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
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: colors.text },
  lead: { marginTop: -spacing.sm, fontSize: 17, lineHeight: 24, color: colors.textSecondary },
  fields: { gap: spacing.md },
  shots: { flexDirection: 'row', gap: spacing.md },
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
