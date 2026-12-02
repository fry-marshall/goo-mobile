import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { UserMeResponseDto, UserMeResponseDtoIdentityStatus } from '@/api/generated/model';
import { Avatar } from '@/components/avatar';
import { displayName } from '@/features/account/display-name';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { ListRow } from '@/components/list-row';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { useMe } from '@/features/account/use-me';
import { useSessionStore } from '@/features/session/session-store';
import { useSignOut } from '@/features/session/use-sign-out';
import { openGooWhatsApp, openTerms } from '@/lib/links';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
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

function Account({ user }: { user: UserMeResponseDto }) {
  const { signOut, isPending } = useSignOut();
  const [confirming, setConfirming] = useState(false);
  const name = displayName(user);
  const document = documentOf(user);

  async function confirmSignOut() {
    setConfirming(false);
    await signOut();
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
        <ListRow title="Mes voitures" onPress={go('/vehicles')} />
        {user.has_vehicles ? <ListRow title="Mes gains" onPress={go('/earnings')} /> : null}
        <ListRow title="Mes locations" onPress={go('/rentals')} />
        <ListRow title="Mes paiements et reçus" onPress={go('/payments')} />
        <ListRow title="Écrire à GoO sur WhatsApp" onPress={() => void openGooWhatsApp()} />
      </View>

      <View style={styles.group}>
        <ListRow title="Mon code secret" onPress={go('/account/pin')} />
        <ListRow title="Mes numéros pour l'argent" onPress={go('/account/payout-accounts')} />
        <ListRow
          title={document.label}
          value={DOCUMENT_STATE_LABELS[document.status]}
          onPress={go('/account/identity')}
        />
        <ListRow title="Vos données et confidentialité" onPress={openTerms} />
      </View>

      <BottomActions>
        <Button
          label="Se déconnecter"
          variant="ghost"
          loading={isPending}
          onPress={() => setConfirming(true)}
        />
      </BottomActions>

      <Dialog
        visible={confirming}
        title="Se déconnecter de GoO ?"
        message="Pour revenir, il faudra votre numéro et votre code secret."
        confirmLabel="Oui, me déconnecter"
        cancelLabel="Annuler"
        destructive
        onConfirm={() => void confirmSignOut()}
        onCancel={() => setConfirming(false)}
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
  name: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  phone: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  group: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
});
