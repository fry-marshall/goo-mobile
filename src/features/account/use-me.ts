import { useUsersGetMe } from '@/api/generated/users/users';

/** The signed-in user; `enabled` stays false for a visitor. */
export function useMe(enabled = true) {
  return useUsersGetMe({ query: { enabled } });
}
