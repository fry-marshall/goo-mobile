import { useAuthRefreshToken, useAuthSignin } from '@/api/generated/auth/auth';

export function useSignIn() {
  return useAuthSignin();
}

/** Opens the kept account with its refresh token, once the biometrics gave it. */
export function useRefreshSession() {
  return useAuthRefreshToken();
}
