import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { PayoutAccountListItemDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { OperatorBadge } from '@/components/operator-badge';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { formatPhone } from '@/lib/phone';
import { colors, spacing } from '@/theme';
import { Text } from '@/components/text';

/** A number with a chevron: touched, it opens its detail to change or delete it (5/12). */
function AccountRow({ account }: { account: PayoutAccountListItemDto }) {
  const operator = PAYOUT_OPERATOR_LABELS[account.operator];
  const phone = formatPhone(account.phone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${operator} ${phone}`}
      onPress={() =>
        router.push({ pathname: '/account/payout-accounts/[id]', params: { id: account.id } })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <OperatorBadge operator={account.operator} />
      <View style={styles.texts}>
        <Text style={styles.phone} numberOfLines={1}>
          {phone}
        </Text>
        <Text style={styles.operator}>{operator}</Text>
      </View>
      <Icon name="chevron" size={20} />
    </Pressable>
  );
}

function addNumber() {
  router.push('/account/payout-accounts/new');
}

export function PayoutAccountsScreen() {
  const accounts = usePayoutAccounts();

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
              <AccountRow key={account.id} account={account} />
            ))}
          </View>
        )}
      </QueryState>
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
  pressed: { opacity: 0.6 },
  texts: { flex: 1, minWidth: 0 },
  phone: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: colors.text },
  operator: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
