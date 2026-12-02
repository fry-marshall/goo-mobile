import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { UserMeResponseDto, UserMeResponseDtoIdentityStatus } from '@/api/generated/model';
import { Avatar } from '@/components/avatar';
import { displayName } from '@/features/account/display-name';
import { useUsersDeleteMe } from '@/api/generated/users/users';
import { Dialog } from '@/components/dialog';
import { Icon, type IconName } from '@/components/icon';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { getErrorMessage } from '@/features/errors/messages';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { useMe } from '@/features/account/use-me';
import { useSessionStore } from '@/features/session/session-store';
import { useSignOut } from '@/features/session/use-sign-out';
import { openGooWhatsApp, openTerms } from '@/lib/links';
import { formatPhone } from '@/lib/phone';
import { colors, sizes, spacing } from '@/theme';
import { IdentityReminder } from './identity-reminder';
import { Text } from '@/components/text';

// identity_status and rccm_status share the same values (missing, sent, verified).
const DOCUMENT_STATE_LABELS: Record<UserMeResponseDtoIdentityStatus, string> = {
  missing: 'À ajouter',
  sent: 'Envoyée',
  verified: 'Vérifiée',
};

function documentOf(user: UserMeResponseDto) {
  return user.role === 'professional'
    ? { label: 'Registre de commerce', status: user.rccm_status }
    : { label: "Pièce d'identité", status: user.identity_status };
}

function go(href: Href) {
  return () => router.push(href);
}

/** One line of the menu (prototype « .menu »): the orange icon tile, the label, an arrow. */
function MenuRow({
  icon,
  label,
  value,
  arrow = false,
  last = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  arrow?: boolean;
  last?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, last ? null : styles.rowLine, pressed && styles.pressed]}
    >
      <View style={styles.tile}>
        <Icon name={icon} size={22} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {arrow ? <Icon name="chevron" size={20} /> : null}
    </Pressable>
  );
}

/** Deletes the account (DELETE /users/me), then leaves the phone like a new one. */
function useDeleteAccount() {
  const queryClient = useQueryClient();
  const mutation = useUsersDeleteMe();
  async function deleteAccount() {
    await mutation.mutateAsync();
    await useSessionStore.getState().clear();
    queryClient.clear();
    router.replace('/');
    showToast('Votre compte est supprimé.');
  }
  return { deleteAccount, isPending: mutation.isPending, error: mutation.error };
}

function Account({ user }: { user: UserMeResponseDto }) {
  const { signOut, isPending } = useSignOut();
  const [confirming, setConfirming] = useState<'signOut' | 'delete' | null>(null);
  const remove = useDeleteAccount();
  const name = displayName(user);
  const document = documentOf(user);

  async function confirmSignOut() {
    await signOut();
    setConfirming(null);
    router.replace('/');
  }

  return (
    <>
      <View style={styles.header}>
        <Avatar name={name} large />
        <View style={styles.identity}>
          <Text accessibilityRole="header" style={styles.name}>
            {name}
          </Text>
          <Text style={styles.phone}>{formatPhone(user.phone)}</Text>
        </View>
      </View>

      {document.status === 'missing' ? (
        <IdentityReminder role={user.role} onAdd={go('/account/identity')} />
      ) : null}

      <View style={styles.group}>
        <MenuRow icon="menu-car" label="Mes voitures" onPress={go('/vehicles')} />
        {user.has_vehicles ? (
          <MenuRow icon="menu-gains" label="Mes gains" onPress={go('/earnings')} />
        ) : null}
        <MenuRow icon="menu-doc" label="Mes locations" onPress={go('/rentals')} />
        <MenuRow icon="menu-card" label="Mes paiements et reçus" onPress={go('/payments')} />
        <MenuRow
          icon="menu-chat"
          label="Écrire à GoO sur WhatsApp"
          last
          onPress={() => void openGooWhatsApp()}
        />
      </View>

      <View style={styles.group}>
        <MenuRow icon="menu-lock" label="Mon code secret" arrow onPress={go('/account/pin')} />
        <MenuRow
          icon="menu-phone"
          label="Où recevoir mon argent"
          arrow
          onPress={go('/account/payout-accounts')}
        />
        <MenuRow
          icon="menu-id"
          label={document.label}
          value={DOCUMENT_STATE_LABELS[document.status]}
          arrow
          onPress={go('/account/identity')}
        />
        <MenuRow
          icon="menu-shield"
          label="Vos données et confidentialité"
          arrow
          last
          onPress={openTerms}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Se déconnecter"
        onPress={() => setConfirming('signOut')}
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
      >
        <Icon name="logout" size={20} />
        <Text style={styles.signOutText}>Se déconnecter</Text>
      </Pressable>

      {/* Kept discreet on purpose: small grey text at the very bottom. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Supprimer mon compte"
        onPress={() => setConfirming('delete')}
        style={styles.delete}
      >
        <Text style={styles.deleteText}>Supprimer mon compte</Text>
      </Pressable>
      {remove.error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {getErrorMessage(remove.error, ACCOUNT_ERROR_MESSAGES)}
        </Text>
      ) : null}

      <Dialog
        visible={confirming === 'signOut'}
        title="Se déconnecter de GoO ?"
        message="Pour revenir, il faudra votre numéro et votre code secret."
        confirmLabel="Oui, me déconnecter"
        cancelLabel="Annuler"
        destructive
        confirmLoading={isPending}
        onConfirm={() => void confirmSignOut()}
        onCancel={() => setConfirming(null)}
      />
      <Dialog
        visible={confirming === 'delete'}
        title="Supprimer votre compte ?"
        message="Vos informations sont effacées et vos voitures ne sont plus louables. C'est définitif."
        confirmLabel="Oui, supprimer mon compte"
        cancelLabel="Non, garder mon compte"
        destructive
        confirmLoading={remove.isPending}
        onConfirm={() => {
          remove.deleteAccount().catch(() => setConfirming(null));
        }}
        onCancel={() => setConfirming(null)}
      />
    </>
  );
}

export function AccountScreen() {
  const signedIn = useSessionStore((state) => state.status === 'signedIn');
  const me = useMe(signedIn);

  return (
    <Screen>
      <QueryState query={me} skeleton="header">
        {(user) => <Account user={user} />}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  identity: { flex: 1, gap: spacing.xxs },
  name: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: colors.text },
  phone: { fontSize: 16, lineHeight: 20, color: colors.textMuted },
  group: {
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: spacing.lg },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  pressed: { opacity: 0.6 },
  tile: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.iconTile,
  },
  rowLabel: { flex: 1, fontSize: 18, lineHeight: 22, fontWeight: '600', color: colors.text },
  rowValue: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  signOut: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#F3D6D3',
    backgroundColor: colors.surface,
  },
  signOutText: { fontSize: 17, fontWeight: '600', color: colors.danger },
  delete: { alignSelf: 'center', minHeight: sizes.touchTarget, justifyContent: 'center' },
  deleteText: { fontSize: 13, color: colors.textFaint },
  error: { fontSize: 14, lineHeight: 20, color: colors.danger, textAlign: 'center' },
});
