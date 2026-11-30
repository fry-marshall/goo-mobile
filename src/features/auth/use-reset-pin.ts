import { useAuthSetPin } from '@/api/generated/auth/auth';

export function useResetPin() {
  return useAuthSetPin();
}
