import { useAuthPhoneStatus } from '@/api/generated/auth/auth';

export function usePhoneStatus() {
  return useAuthPhoneStatus();
}
