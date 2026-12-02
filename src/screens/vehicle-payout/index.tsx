import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type {
  CreatePayoutAccountDtoOperator,
  PayoutAccountListItemDto,
  UpdateOwnerVehicleDto,
} from '@/api/generated/model';
import { getUsersFindPayoutAccountsQueryKey } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { OperatorBadge } from '@/components/operator-badge';
import { OperatorChoices } from '@/components/operator-choices';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/skeleton';
import { StepHeader } from '@/components/step-header';
import { ErrorState } from '@/components/error-state';
import { useMe } from '@/features/account/use-me';
import { useAddPayoutAccount, usePayoutAccounts } from '@/features/account/use-payout-accounts';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { PAYOUT_ERROR_MESSAGES, VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { NEW_VEHICLE_STEPS, useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { VehicleEditScreen } from '@/screens/owner-vehicle/edit-screen';
import { COUNTRIES, formatPhone, isCompleteNumber, toE164 } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

export type VehiclePayoutScreenProps = { vehicleId?: string };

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
      <OperatorChoices value={operator} onChange={onOperator} />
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
      <OperatorBadge operator={account.operator} />
      <View style={styles.accountTexts}>
        <Text style={styles.accountPhone}>{phone}</Text>
        <Text style={styles.accountOperator}>{label}</Text>
      </View>
      <View style={[styles.radio, selected ? styles.radioOn : null]} />
    </Pressable>
  );
}

/** The number chosen in the list, or a new number added to the account before it is used. */
function usePayoutChoice(initialPicked: string | null) {
  const queryClient = useQueryClient();
  const me = useMe();
  const accounts = usePayoutAccounts();
  const addAccount = useAddPayoutAccount();
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string | null>(initialPicked);
  const [operator, setOperator] = useState<CreatePayoutAccountDtoOperator | null>(null);
  const [digits, setDigits] = useState<string | null>(null);

  const phoneDigits = digits ?? nationalDigits(me.data?.phone);
  const list = accounts.data ?? [];
  const isNew = adding || list.length === 0;
  const canContinue = isNew
    ? operator !== null && isCompleteNumber('CI', phoneDigits)
    : list.some((account) => account.id === picked);

  async function accountId(): Promise<string | null> {
    if (!isNew) return picked;
    if (!operator || addAccount.isPending) return null;
    const account = await addAccount.mutateAsync({
      data: { operator, phone: toE164('CI', phoneDigits) },
    });
    void queryClient.invalidateQueries({ queryKey: getUsersFindPayoutAccountsQueryKey() });
    return account.id;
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

  const addError = addAccount.isError ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {getErrorMessage(addAccount.error, PAYOUT_ERROR_MESSAGES)}
    </Text>
  ) : null;

  return {
    body,
    addError,
    isNew,
    canContinue,
    picked,
    adding: addAccount.isPending,
    accountId,
  };
}

function NewVehiclePayout() {
  const payoutAccountId = useNewVehicleStore((state) => state.payoutAccountId);
  const update = useNewVehicleStore((state) => state.update);
  const choice = usePayoutChoice(payoutAccountId);

  async function submit() {
    try {
      const accountId = await choice.accountId();
      if (!accountId) return;
      update({ payoutAccountId: accountId });
      router.push('/vehicles/new/identity');
    } catch {
      // The error of the new number is shown above the button.
    }
  }

  return (
    <Screen
      back={false}
      keyboardAware
      footer={
        <>
          {choice.addError}
          <Button
            label="Continuer"
            disabled={!choice.canContinue}
            loading={choice.adding}
            needsNetwork={choice.isNew}
            onPress={() => void submit()}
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
      {choice.body()}
    </Screen>
  );
}

function EditVehiclePayout({ vehicleId, saved }: { vehicleId: string; saved: string | null }) {
  const choice = usePayoutChoice(saved);

  async function change(): Promise<UpdateOwnerVehicleDto | null> {
    const accountId = await choice.accountId();
    return accountId ? { payout_account_id: accountId } : null;
  }

  return (
    <VehicleEditScreen
      vehicleId={vehicleId}
      title="Gains envoyés sur"
      detail="GoO envoie l'argent de cette voiture sur ce numéro après chaque location."
      change={choice.canContinue ? change : null}
      footerError={choice.addError}
    >
      {choice.body()}
    </VehicleEditScreen>
  );
}

function EditVehiclePayoutLoader({ vehicleId }: { vehicleId: string }) {
  const vehicle = useOwnerVehicle(vehicleId);
  return (
    <QueryState query={vehicle} skeleton="row" errorMessages={VEHICLE_ERROR_MESSAGES}>
      {(data) => (
        <EditVehiclePayout vehicleId={vehicleId} saved={data.payout_account?.id ?? null} />
      )}
    </QueryState>
  );
}

export function VehiclePayoutScreen({ vehicleId }: VehiclePayoutScreenProps) {
  return vehicleId ? <EditVehiclePayoutLoader vehicleId={vehicleId} /> : <NewVehiclePayout />;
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
  accountSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  accountTexts: { flex: 1 },
  accountPhone: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: colors.text },
  accountOperator: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#C9C5BE' },
  radioOn: { borderWidth: 7, borderColor: colors.primary },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
});
