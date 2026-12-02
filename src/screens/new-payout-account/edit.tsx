import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { usePayoutAccounts } from '@/features/account/use-payout-accounts';

import { NewPayoutAccountScreen } from './index';

/** The number from the list (the API has no GET by id), filled in to be changed. */
export function EditPayoutAccountScreen({ id }: { id: string }) {
  const accounts = usePayoutAccounts();
  const account = accounts.data?.find((item) => item.id === id);
  if (account) return <NewPayoutAccountScreen account={account} />;
  return (
    <Screen title="Modifier le numéro">
      <QueryState
        query={accounts}
        skeleton="row"
        errorMessages={ACCOUNT_ERROR_MESSAGES}
        isEmpty={() => true}
        empty={<EmptyState title="Ce numéro n'existe plus" />}
      >
        {() => null}
      </QueryState>
    </Screen>
  );
}
