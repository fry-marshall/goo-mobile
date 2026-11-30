import type { Href } from 'expo-router';
import { create } from 'zustand';

import type { OtpResponseDtoPurpose, SignupDtoRole } from '@/api/generated/model';
import { DEFAULT_COUNTRY, type CountryCode } from '@/lib/phone';

export type SignupProfile =
  | { role: Extract<SignupDtoRole, 'individual'>; firstName: string; lastName: string }
  | { role: Extract<SignupDtoRole, 'professional'>; companyName: string };

// The sign-in / sign-up / forgotten PIN flow between its screens. The PIN never goes here.
type AuthFlowState = {
  country: CountryCode;
  phone: string | null;
  displayName: string | null;
  purpose: OtpResponseDtoPurpose | null;
  sentTo: string | null;
  otpToken: string | null;
  profile: SignupProfile | null;
  returnTo: string | null;
  update: (patch: Partial<Omit<AuthFlowState, 'update' | 'reset'>>) => void;
  reset: () => void;
};

const initial = {
  country: DEFAULT_COUNTRY,
  phone: null,
  displayName: null,
  purpose: null,
  sentTo: null,
  otpToken: null,
  profile: null,
  returnTo: null,
};

export const useAuthFlowStore = create<AuthFlowState>((set) => ({
  ...initial,
  update: (patch) => set(patch),
  reset: () => set(initial),
}));

// Only a path inside the app: "//host" or "https://…" would leave it.
function isAppPath(path: string | null): path is string {
  return !!path && path.startsWith('/') && !path.startsWith('//');
}

/** Where to go once signed in (the returnTo of "Votre numéro", or home); ends the flow. */
export function takeReturnTo(): Href {
  const { returnTo, reset } = useAuthFlowStore.getState();
  reset();
  return (isAppPath(returnTo) ? returnTo : '/') as Href;
}
