import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import type { CreatePayoutAccountDtoOperator, PayoutAccountDto } from '@/api/generated/model';
import { getUsersFindPayoutAccountsQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { OperatorChoices } from '@/components/operator-choices';
import { Screen } from '@/components/screen';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useMe } from '@/features/account/use-me';
import {
  useAddPayoutAccount,
  useUpdatePayoutAccount,
} from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { COUNTRIES, isCompleteNumber, toE164 } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

const IVORIAN_DIAL_CODE = COUNTRIES.find((country) => country.code === 'CI')?.dialCode ?? '+225';

/** "+2250707123456" → "0707123456"; another country's number is not offered. */
function nationalDigits(e164: string | undefined): string {
  if (!e164?.startsWith(IVORIAN_DIAL_CODE)) return '';
  return e164.slice(IVORIAN_DIAL_CODE.length);
}

function groupByTwo(digits: string): string {
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
}

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/account/payout-accounts');
}

/** Adds a number, or changes `account` when given (Shallmar, 2/12: « modifier le numéro »). */
export function NewPayoutAccountScreen({ account }: { account?: PayoutAccountDto } = {}) {
  const queryClient = useQueryClient();
  const me = useMe();
  const addAccount = useAddPayoutAccount();
  const updateAccount = useUpdatePayoutAccount();
  const saving = account ? updateAccount : addAccount;
  const [operator, setOperator] = useState<CreatePayoutAccountDtoOperator | null>(
    account?.operator ?? null,
  );
  const [digits, setDigits] = useState<string | null>(null);

  const phoneDigits = digits ?? nationalDigits(account?.phone ?? me.data?.phone);
  const ready = operator !== null && isCompleteNumber('CI', phoneDigits);

  function submit() {
    if (!operator || saving.isPending) return;
    const data = { operator, phone: toE164('CI', phoneDigits) };
    if (account) {
      updateAccount.mutate(
        { id: account.id, data },
        {
          onSuccess: () => {
            showToast('Numéro modifié');
            leave();
          },
        },
      );
      return;
    }
    addAccount.mutate(
      { data },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getUsersFindPayoutAccountsQueryKey() });
          showToast('Numéro ajouté');
          leave();
        },
      },
    );
  }

  return (
    <Screen
      title={account ? 'Modifier le numéro' : 'Ajouter un numéro'}
      subtitle="Un numéro mobile money de Côte d'Ivoire, pour recevoir vos gains."
      keyboardAware
      footer={
        <>
          {saving.isError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(saving.error, ACCOUNT_ERROR_MESSAGES)}
            </Text>
          ) : null}
          <Button
            label={account ? 'Enregistrer' : 'Ajouter ce numéro'}
            disabled={!ready}
            loading={saving.isPending}
            needsNetwork
            onPress={submit}
          />
        </>
      }
    >
      <OperatorChoices value={operator} onChange={setOperator} />
      <TextInput
        accessibilityLabel="Numéro"
        placeholder="07 00 00 00 00"
        placeholderTextColor={colors.textFaint}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        value={groupByTwo(phoneDigits)}
        onChangeText={(text) => setDigits(text.replace(/\D/g, '').slice(0, 10))}
        style={styles.input}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
