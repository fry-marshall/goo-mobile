import { useQueryClient } from '@tanstack/react-query';

import {
  getUsersFindPayoutAccountsQueryKey,
  useUsersCreatePayoutAccount,
  useUsersDeletePayoutAccount,
  useUsersFindPayoutAccounts,
  useUsersUpdatePayoutAccount,
} from '@/api/generated/users/users';

export function usePayoutAccounts() {
  return useUsersFindPayoutAccounts();
}

function useRefreshPayoutAccounts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: getUsersFindPayoutAccountsQueryKey() });
}

/** The caller refreshes the list when it needs it (the new-car flow uses the new id at once). */
export function useAddPayoutAccount() {
  return useUsersCreatePayoutAccount();
}

export function useDeletePayoutAccount() {
  const refresh = useRefreshPayoutAccounts();
  return useUsersDeletePayoutAccount({ mutation: { onSuccess: () => void refresh() } });
}

/** Same id: the cars paid on this number keep it (PUT /users/me/payout-accounts/:id). */
export function useUpdatePayoutAccount() {
  const refresh = useRefreshPayoutAccounts();
  return useUsersUpdatePayoutAccount({ mutation: { onSuccess: () => void refresh() } });
}
