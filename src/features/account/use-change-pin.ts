import { useUsersUpdatePin } from '@/api/generated/users/users';

export function useChangePin() {
  return useUsersUpdatePin();
}
