import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/fetcher';
import type { RentalAsOwnerItemDto, ValidateRentalCodeResponseDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { CodeBoxes } from '@/components/code-boxes';
import { EmptyState } from '@/components/empty-state';
import { NumberPad } from '@/components/number-pad';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';
import { useOwnerRental } from '@/features/rentals/use-my-rentals';
import { useValidateCode } from '@/features/rentals/use-validate-code';
import { PAYOUT_OPERATOR_LABELS } from '@/features/vehicles/labels';
import { formatAmount } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

export type HandoverScreenProps = { rentalId: string };

const CODE_LENGTH = 4;
const WRONG_CODE = 'INVALID_VALIDATION_CODE';

function isWrongCode(error: unknown): boolean {
  return error instanceof ApiError && error.code === WRONG_CODE;
}

function KeysHandedOver({ name, result }: { name: string; result: ValidateRentalCodeResponseDto }) {
  const { payout } = result;
  return (
    <View style={styles.done}>
      <Text accessibilityRole="header" style={styles.title}>
        {`Tout est bon ! Donnez les clés à ${name}.`}
      </Text>
      <Text style={styles.detail}>
        {`Vous recevez ${formatAmount(result.owner_amount)} sur votre ${
          PAYOUT_OPERATOR_LABELS[payout.operator]
        } ${formatPhone(payout.phone)} dans quelques minutes.`}
      </Text>
    </View>
  );
}

function CodeEntry({ rental }: { rental: RentalAsOwnerItemDto }) {
  const [code, setCode] = useState('');
  const validation = useValidateCode(rental.id);
  const name = rental.renter.display_name;
  const wrongCode = validation.isError && isWrongCode(validation.error);

  if (validation.data) return <KeysHandedOver name={name} result={validation.data} />;

  function typeDigit(digit: string) {
    if (validation.isPending) return;
    // After an error the owner starts the code again.
    const current = validation.isError ? '' : code;
    if (validation.isError) validation.reset();
    const next = `${current}${digit}`.slice(0, CODE_LENGTH);
    setCode(next);
    if (next.length === CODE_LENGTH) validation.validate(next);
  }

  function deleteDigit() {
    if (validation.isPending) return;
    if (validation.isError) validation.reset();
    setCode((current) => current.slice(0, -1));
  }

  return (
    <View style={styles.entry}>
      <Text accessibilityRole="header" style={styles.title}>
        {`Le code de ${name}`}
      </Text>
      <CodeBoxes
        value={code}
        length={CODE_LENGTH}
        state={validation.isError ? 'error' : 'idle'}
        shake={validation.isError}
      />
      {validation.isPending ? <Text style={styles.detail}>On vérifie le code…</Text> : null}
      {validation.isError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {wrongCode
            ? `Ce n'est pas le bon code. Redemandez-le à ${name}.`
            : getErrorMessage(validation.error, RENTAL_ERROR_MESSAGES)}
        </Text>
      ) : null}
      <NumberPad onDigit={typeDigit} onDelete={deleteDigit} disabled={validation.isPending} />
    </View>
  );
}

export function HandoverScreen({ rentalId }: HandoverScreenProps) {
  const rental = useOwnerRental(rentalId);

  return (
    <Screen>
      <BackButton />
      <QueryState
        query={rental}
        skeleton="header"
        isEmpty={(data) => data === null}
        empty={<EmptyState title="Cette location n'est plus dans vos locations" />}
      >
        {(data) => (data ? <CodeEntry rental={data} /> : null)}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { gap: spacing.xl },
  done: { gap: spacing.md },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  detail: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  error: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.danger,
    textAlign: 'center',
  },
});
