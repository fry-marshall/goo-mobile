import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PayoutAccountListItemDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useDeletePayoutAccount, usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';

function AccountRow({
  account,
  deleting,
  onDelete,
}: {
  account: PayoutAccountListItemDto;
  deleting: boolean;
  onDelete: () => void;
}) {
  const operator = PAYOUT_OPERATOR_LABELS[account.operator];
  const phone = formatPhone(account.phone);
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.operator}>{operator}</Text>
        <Text style={styles.phone}>{phone}</Text>
      </View>
      <Button
        label="Supprimer"
        accessibilityLabel={`Supprimer ${operator} ${phone}`}
        variant="link"
        loading={deleting}
        needsNetwork
        onPress={onDelete}
      />
    </View>
  );
}

function addNumber() {
  router.push('/account/payout-accounts/new');
}

export function PayoutAccountsScreen() {
  const accounts = usePayoutAccounts();
  const deleteAccount = useDeletePayoutAccount();
  const [toDelete, setToDelete] = useState<string | null>(null);

  function confirmDelete() {
    const id = toDelete;
    setToDelete(null);
    if (!id) return;
    deleteAccount.mutate(
      { id },
      { onError: (caught) => showToast(getErrorMessage(caught, ACCOUNT_ERROR_MESSAGES)) },
    );
  }

  return (
    <Screen footer={<Button label="Ajouter un numéro" onPress={addNumber} />}>
      <BackButton />
      <Text accessibilityRole="header" style={styles.title}>
        Mes numéros pour l&apos;argent
      </Text>
      <Text style={styles.lead}>GoO envoie vos gains sur ces numéros mobile money.</Text>
      <QueryState
        query={accounts}
        skeleton="row"
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title="Aucun numéro pour le moment" />}
      >
        {(list) => (
          <View style={styles.list}>
            {list.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                deleting={deleteAccount.isPending && deleteAccount.variables?.id === account.id}
                onDelete={() => setToDelete(account.id)}
              />
            ))}
          </View>
        )}
      </QueryState>
      <Dialog
        visible={toDelete !== null}
        title="Supprimer ce numéro ?"
        message="GoO n'enverra plus d'argent sur ce numéro."
        confirmLabel="Oui, supprimer"
        cancelLabel="Annuler"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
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
  lead: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  list: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  texts: { flex: 1, gap: spacing.xxs },
  operator: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  phone: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
});
