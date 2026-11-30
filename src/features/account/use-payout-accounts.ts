import {
  useUsersCreatePayoutAccount,
  useUsersDeletePayoutAccount,
  useUsersFindPayoutAccounts,
} from '@/api/generated/users/users';

export function usePayoutAccounts() {
  return useUsersFindPayoutAccounts();
}

export function useAddPayoutAccount() {
  return useUsersCreatePayoutAccount();
}

export function useDeletePayoutAccount() {
  return useUsersDeletePayoutAccount();
}
