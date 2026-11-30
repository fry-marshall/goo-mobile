import { create } from 'zustand';

type PreferencesState = {
  locationIntroSeen: boolean;
  biometricsOffered: boolean;
  reminderShownFor: string | null;
  setLocationIntroSeen: () => void;
  setBiometricsOffered: () => void;
  setReminderShownFor: (key: string) => void;
  reset: () => void;
};

const initial = { locationIntroSeen: false, biometricsOffered: false, reminderShownFor: null };

export const usePreferencesStore = create<PreferencesState>((set) => ({
  ...initial,
  setLocationIntroSeen: () => set({ locationIntroSeen: true }),
  setBiometricsOffered: () => set({ biometricsOffered: true }),
  setReminderShownFor: (key) => set({ reminderShownFor: key }),
  reset: () => set(initial),
}));
