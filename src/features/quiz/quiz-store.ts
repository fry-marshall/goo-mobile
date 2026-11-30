import { create } from 'zustand';

import { notImplemented } from '@/lib/not-implemented';

type QuizState = {
  order: readonly string[];
  answers: Readonly<Record<string, string>>;
  start: () => void;
  answer: (questionId: string, answerId: string) => void;
};

export const useQuizStore = create<QuizState>(() => ({
  order: [],
  answers: {},
  start: () => notImplemented('quiz start'),
  answer: () => notImplemented('quiz answer'),
}));

export function quizScore(_answers: Readonly<Record<string, string>>): number {
  return notImplemented('quizScore');
}

/** "Très bien, vous connaissez la route !" for 4 / 5, and so on. */
export function quizResultMessage(_score: number, _total: number): string {
  return notImplemented('quizResultMessage');
}
