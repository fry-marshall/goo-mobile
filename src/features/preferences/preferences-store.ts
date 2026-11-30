import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type Preferences = {
  locationIntroSeen: boolean;
  biometricsOffered: boolean;
  // The identity document (or trade register) is offered once, at the first request (D-038).
  identityOffered: boolean;
  reminderShownFor: string | null;
};

type PreferencesState = Preferences & {
  setLocationIntroSeen: () => void;
  setBiometricsOffered: () => void;
  setIdentityOffered: () => void;
  setReminderShownFor: (key: string) => void;
  reset: () => void;
};

const initial: Preferences = {
  locationIntroSeen: false,
  biometricsOffered: false,
  identityOffered: false,
  reminderShownFor: null,
};

// Nothing secret here: plain AsyncStorage is enough, the session lives in SecureStore.
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...initial,
      setLocationIntroSeen: () => set({ locationIntroSeen: true }),
      setBiometricsOffered: () => set({ biometricsOffered: true }),
      setIdentityOffered: () => set({ identityOffered: true }),
      setReminderShownFor: (key) => set({ reminderShownFor: key }),
      reset: () => set(initial),
    }),
    {
      name: 'goo.preferences',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        locationIntroSeen,
        biometricsOffered,
        identityOffered,
        reminderShownFor,
      }) => ({
        locationIntroSeen,
        biometricsOffered,
        identityOffered,
        reminderShownFor,
      }),
    },
  ),
);
