import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type {
  CreatePayoutAccountDtoOperator,
  PayoutAccountListItemDto,
} from '@/api/generated/model';
import { getUsersFindPayoutAccountsQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { StepHeader } from '@/components/step-header';
import { ErrorState } from '@/components/error-state';
import { useMe } from '@/features/account/use-me';
import { useAddPayoutAccount, usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { PAYOUT_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { NEW_VEHICLE_STEPS, useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { COUNTRIES, formatPhone, isCompleteNumber, toE164 } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

export type VehiclePayoutScreenProps = { vehicleId?: string };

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

function NewNumber({
  operator,
  digits,
  onOperator,
  onDigits,
}: {
  operator: CreatePayoutAccountDtoOperator | null;
  digits: string;
  onOperator: (operator: CreatePayoutAccountDtoOperator) => void;
  onDigits: (digits: string) => void;
}) {
  return (
    <View style={styles.block}>
      <View style={styles.choices}>
        {OPERATORS.map(([value, label]) => (
          <Chip
            key={value}
            label={label}
            selected={operator === value}
            onPress={() => onOperator(value)}
          />
        ))}
      </View>
      <TextInput
        accessibilityLabel="Numéro"
        placeholder="07 00 00 00 00"
        placeholderTextColor={colors.textFaint}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        value={groupByTwo(digits)}
        onChangeText={(text) => onDigits(text.replace(/\D/g, '').slice(0, 10))}
        style={styles.input}
      />
    </View>
  );
}

function AccountChoice({
  account,
  selected,
  onPress,
}: {
  account: PayoutAccountListItemDto;
  selected: boolean;
  onPress: () => void;
}) {
  const label = PAYOUT_OPERATOR_LABELS[account.operator];
  const phone = formatPhone(account.phone);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label} · ${phone}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.account, selected ? styles.accountSelected : null]}
    >
      <Text style={styles.accountOperator}>{label}</Text>
      <Text style={styles.accountPhone}>{phone}</Text>
    </Pressable>
  );
}

export function VehiclePayoutScreen(_props: VehiclePayoutScreenProps) {
  const queryClient = useQueryClient();
  const me = useMe();
  const accounts = usePayoutAccounts();
  const addAccount = useAddPayoutAccount();
  const payoutAccountId = useNewVehicleStore((state) => state.payoutAccountId);
  const update = useNewVehicleStore((state) => state.update);
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string | null>(payoutAccountId);
  const [operator, setOperator] = useState<CreatePayoutAccountDtoOperator | null>(null);
  const [digits, setDigits] = useState<string | null>(null);

  const phoneDigits = digits ?? nationalDigits(me.data?.phone);
  const list = accounts.data ?? [];
  const isNew = adding || list.length === 0;
  const canContinue = isNew
    ? operator !== null && isCompleteNumber('CI', phoneDigits)
    : list.some((account) => account.id === picked);

  function next(accountId: string) {
    update({ payoutAccountId: accountId });
    router.push('/vehicles/new/identity');
  }

  function submit() {
    if (!isNew) {
      if (picked) next(picked);
      return;
    }
    if (!operator || addAccount.isPending) return;
    addAccount.mutate(
      { data: { operator, phone: toE164('CI', phoneDigits) } },
      {
        onSuccess: (account) => {
          void queryClient.invalidateQueries({ queryKey: getUsersFindPayoutAccountsQueryKey() });
          next(account.id);
        },
      },
    );
  }

  function body() {
    if (accounts.data === undefined) {
      if (accounts.isError && !accounts.isLoading) {
        return (
          <ErrorState
            message={getErrorMessage(accounts.error)}
            onRetry={() => void accounts.refetch()}
          />
        );
      }
      return <Skeleton variant="row" count={3} />;
    }
    if (isNew) {
      return (
        <NewNumber
          operator={operator}
          digits={phoneDigits}
          onOperator={setOperator}
          onDigits={setDigits}
        />
      );
    }
    return (
      <View style={styles.block}>
        {list.map((account) => (
          <AccountChoice
            key={account.id}
            account={account}
            selected={picked === account.id}
            onPress={() => setPicked(account.id)}
          />
        ))}
        <Button label="Ajouter un numéro" variant="link" onPress={() => setAdding(true)} />
      </View>
    );
  }

  return (
    <Screen
      keyboardAware
      footer={
        <>
          {addAccount.isError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {getErrorMessage(addAccount.error, PAYOUT_ERROR_MESSAGES)}
            </Text>
          ) : null}
          <Button
            label="Continuer"
            disabled={!canContinue}
            loading={addAccount.isPending}
            needsNetwork={isNew}
            onPress={submit}
          />
        </>
      }
    >
      <StepHeader
        step={4}
        total={NEW_VEHICLE_STEPS.length}
        title="Où recevoir vos gains ?"
        detail="GoO envoie votre argent sur ce numéro après chaque location."
      />
      {body()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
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
  account: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  accountSelected: { borderColor: colors.ink, backgroundColor: colors.primaryTint },
  accountOperator: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  accountPhone: { fontSize: fontSize.body, color: colors.textSecondary },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
});
