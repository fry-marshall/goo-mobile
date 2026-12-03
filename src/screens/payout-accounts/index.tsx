import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { PayoutAccountListItemDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { OperatorBadge } from '@/components/operator-badge';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useDeletePayoutAccount, usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { formatPhone } from '@/lib/phone';
import { colors, spacing } from '@/theme';
import { Text } from '@/components/text';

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
      <OperatorBadge operator={account.operator} />
      <View style={styles.texts}>
        <Text style={styles.phone} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {phone}
        </Text>
        <Text style={styles.operator}>{operator}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Modifier ${operator} ${phone}`}
        hitSlop={spacing.sm}
        onPress={() =>
          router.push({ pathname: '/account/payout-accounts/[id]', params: { id: account.id } })
        }
      >
        <Text style={styles.edit}>Modifier</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Supprimer ${operator} ${phone}`}
        accessibilityState={{ busy: deleting, disabled: deleting }}
        disabled={deleting}
        hitSlop={spacing.sm}
        onPress={onDelete}
      >
        {deleting ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : (
          <Text style={styles.delete}>Supprimer</Text>
        )}
      </Pressable>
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
    <Screen
      title="Où recevoir mon argent"
      subtitle="GoO envoie vos gains sur ces numéros."
      footer={<Button label="Ajouter un numéro" onPress={addNumber} />}
    >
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
  list: { gap: spacing.sm },
  row: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
  },
  texts: { flex: 1, minWidth: 0 },
  phone: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: colors.text },
  operator: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  edit: { fontSize: 14, fontWeight: '600', color: colors.link },
  delete: { fontSize: 14, fontWeight: '600', color: colors.danger },
});
