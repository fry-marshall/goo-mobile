import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { OperatorBadge } from '@/components/operator-badge';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useDeletePayoutAccount, usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

function cars(count: number): string {
  if (count === 0) return 'Aucune voiture ne reçoit ses gains ici.';
  return count === 1
    ? '1 voiture reçoit ses gains sur ce numéro.'
    : `${count} voitures reçoivent leurs gains sur ce numéro.`;
}

function backToList() {
  if (router.canGoBack()) router.back();
  else router.replace('/account/payout-accounts');
}

/** One payout number: change it or delete it (Shallmar, 5/12: chevron, then the detail). */
export function PayoutAccountScreen({ id }: { id: string }) {
  const accounts = usePayoutAccounts();
  const remove = useDeletePayoutAccount();
  const [confirming, setConfirming] = useState(false);
  const account = accounts.data?.find((item) => item.id === id);

  function confirmDelete() {
    setConfirming(false);
    remove.mutate(
      { id },
      {
        onSuccess: () => {
          showToast('Numéro supprimé');
          backToList();
        },
      },
    );
  }

  return (
    <Screen
      title="Mon numéro"
      footer={
        account ? (
          <>
            {remove.isError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {getErrorMessage(remove.error, ACCOUNT_ERROR_MESSAGES)}
              </Text>
            ) : null}
            <Button
              label="Modifier"
              onPress={() =>
                router.push({ pathname: '/account/payout-accounts/[id]/edit', params: { id } })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: remove.isPending, disabled: remove.isPending }}
              disabled={remove.isPending}
              onPress={() => setConfirming(true)}
              style={styles.delete}
            >
              {remove.isPending ? (
                <ActivityIndicator color={colors.danger} />
              ) : (
                <Text style={styles.deleteText}>Supprimer ce numéro</Text>
              )}
            </Pressable>
          </>
        ) : undefined
      }
    >
      <QueryState query={accounts} skeleton="row" errorMessages={ACCOUNT_ERROR_MESSAGES}>
        {() =>
          account ? (
            <View style={styles.card}>
              <OperatorBadge operator={account.operator} size={56} />
              <Text style={styles.phone}>{formatPhone(account.phone)}</Text>
              <Text style={styles.operator}>{PAYOUT_OPERATOR_LABELS[account.operator]}</Text>
              <Text style={styles.cars}>{cars(account.vehicles_count)}</Text>
            </View>
          ) : (
            <EmptyState title="Ce numéro n'existe plus" />
          )
        }
      </QueryState>
      <Dialog
        visible={confirming}
        title="Supprimer ce numéro ?"
        message="GoO n'enverra plus d'argent sur ce numéro."
        confirmLabel="Oui, supprimer"
        cancelLabel="Annuler"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  phone: {
    marginTop: spacing.sm,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  operator: { fontSize: fontSize.body, color: colors.textMuted },
  cars: { marginTop: spacing.sm, fontSize: fontSize.small, color: colors.textSecondary },
  delete: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontSize: fontSize.body, fontWeight: '700', color: colors.danger },
  error: { fontSize: fontSize.small, color: colors.danger, textAlign: 'center' },
});
