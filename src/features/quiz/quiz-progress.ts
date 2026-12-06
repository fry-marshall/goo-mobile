import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { PASS_SCORE, QUIZ_SERIES } from '@/features/quiz/series';

type QuizProgressState = {
  /** The best score of each series played, by series id. Kept on the phone. */
  best: Readonly<Record<number, number>>;
  record: (seriesId: number, score: number) => void;
  reset: () => void;
};

// Nothing secret, nothing sent to the API: plain AsyncStorage, like the preferences.
export const useQuizProgressStore = create<QuizProgressState>()(
  persist(
    (set) => ({
      best: {},
      record: (seriesId, score) =>
        set((state) => ({
          best: { ...state.best, [seriesId]: Math.max(state.best[seriesId] ?? 0, score) },
        })),
      reset: () => set({ best: {} }),
    }),
    {
      name: 'goo.quiz-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ best }) => ({ best }),
    },
  ),
);

export function isPassed(best: Readonly<Record<number, number>>, seriesId: number): boolean {
  return (best[seriesId] ?? 0) >= PASS_SCORE;
}

export function passedCount(best: Readonly<Record<number, number>>): number {
  return QUIZ_SERIES.filter((series) => isPassed(best, series.id)).length;
}

/** The first series not passed yet, or null once the 5 are passed. */
export function nextSeriesId(best: Readonly<Record<number, number>>): number | null {
  return QUIZ_SERIES.find((series) => !isPassed(best, series.id))?.id ?? null;
}
