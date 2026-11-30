import { useUsersGetMe } from '@/api/generated/users/users';

export function useMe() {
  return useUsersGetMe();
}
