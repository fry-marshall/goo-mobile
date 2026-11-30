import { create } from 'zustand';

type PreferencesState = {
  locationIntroSeen: boolean;
  biometricsOffered: boolean;
  // The identity document (or trade register) is offered once, at the first request (D-038).
  identityOffered: boolean;
  reminderShownFor: string | null;
  setLocationIntroSeen: () => void;
  setBiometricsOffered: () => void;
  setIdentityOffered: () => void;
  setReminderShownFor: (key: string) => void;
  reset: () => void;
};

const initial = {
  locationIntroSeen: false,
  biometricsOffered: false,
  identityOffered: false,
  reminderShownFor: null,
};

export const usePreferencesStore = create<PreferencesState>((set) => ({
  ...initial,
  setLocationIntroSeen: () => set({ locationIntroSeen: true }),
  setBiometricsOffered: () => set({ biometricsOffered: true }),
  setIdentityOffered: () => set({ identityOffered: true }),
  setReminderShownFor: (key) => set({ reminderShownFor: key }),
  reset: () => set(initial),
}));
