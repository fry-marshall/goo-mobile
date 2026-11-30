import { useUsersUpdateMe } from '@/api/generated/users/users';

/** Front and back of the ID, or RCCM number and register photo (PUT /users/me, multipart). */
export function useSendIdentity() {
  return useUsersUpdateMe();
}
