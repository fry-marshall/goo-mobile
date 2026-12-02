import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { CreatePayoutAccountDtoOperator } from '@/api/generated/model';
import { getUsersFindPayoutAccountsQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { showToast } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { useMe } from '@/features/account/use-me';
import { useAddPayoutAccount } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { COUNTRIES, isCompleteNumber, toE164 } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

const OPERATORS = Object.entries(PAYOUT_OPERATOR_LABELS) as [
  CreatePayoutAccountDtoOperator,
  string,
][];

const IVORIAN_DIAL_CODE = COUNTRIES.find((country) => country.code === 'CI')?.dialCode ?? '+225';

/** "+2250707123456" → "0707123456"; another country's number is not offered. */
function nationalDigits(e164: string | undefined): string {
  if (!e164?.startsWith(IVORIAN_DIAL_CODE)) return '';
  return e164.slice(IVORIAN_DIAL_CODE.length);
}

function groupByTwo(digits: string): string {
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
}

export function NewPayoutAccountScreen() {
  const queryClient = useQueryClient();
  const me = useMe();
  const addAccount = useAddPayoutAccount();
  const [operator, setOperator] = useState<CreatePayoutAccountDtoOperator | null>(null);
  const [digits, setDigits] = useState<string | null>(null);

  const phoneDigits = digits ?? nationalDigits(me.data?.phone);
  const ready = operator !== null && isCompleteNumber('CI', phoneDigits);

  function submit() {
    if (!operator || addAccount.isPending) return;
    addAccount.mutate(
      { data: { operator, phone: toE164('CI', phoneDigits) } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getUsersFindPayoutAccountsQueryKey() });
          showToast('Numéro ajouté');
          if (router.canGoBack()) router.back();
          else router.replace('/account/payout-accounts');
        },
      },
    );
  }

  return (
    <Screen
      keyboardAware
      footer={
        <>
          {addAccount.isError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(addAccount.error, ACCOUNT_ERROR_MESSAGES)}
            </Text>
          ) : null}
          <Button
            label="Ajouter ce numéro"
            disabled={!ready}
            loading={addAccount.isPending}
            needsNetwork
            onPress={submit}
          />
        </>
      }
    >
      <Text accessibilityRole="header" style={styles.title}>
        Ajouter un numéro
      </Text>
      <Text style={styles.lead}>
        Un numéro mobile money de Côte d&apos;Ivoire, pour recevoir vos gains.
      </Text>
      <View style={styles.choices}>
        {OPERATORS.map(([value, label]) => (
          <Chip
            key={value}
            label={label}
            selected={operator === value}
            onPress={() => setOperator(value)}
          />
        ))}
      </View>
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
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  lead: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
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
