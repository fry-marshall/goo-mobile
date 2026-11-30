import { create } from 'zustand';

import { QUIZ_QUESTIONS } from '@/features/quiz/questions';

type QuizState = {
  order: readonly string[];
  answers: Readonly<Record<string, string>>;
  /** Position in `order` of the question on screen. */
  index: number;
  start: () => void;
  answer: (questionId: string, answerId: string) => void;
  next: () => void;
};

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = result[i] as T;
    result[i] = result[j] as T;
    result[j] = a;
  }
  return result;
}

function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

// "Recommencer" must ask the questions in another order (section 11), so a draw equal to the
// previous order is drawn again.
function newOrder(previous: readonly string[]): string[] {
  const ids = QUIZ_QUESTIONS.map((question) => question.id);
  if (ids.length < 2) return ids;
  let order = shuffle(ids);
  while (sameOrder(order, previous)) order = shuffle(ids);
  return order;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  order: [],
  answers: {},
  index: 0,
  start: () => set({ order: newOrder(get().order), answers: {}, index: 0 }),
  answer: (questionId, answerId) => {
    const { answers } = get();
    if (answers[questionId] !== undefined) return;
    set({ answers: { ...answers, [questionId]: answerId } });
  },
  next: () => set((state) => ({ index: state.index + 1 })),
}));

export function quizScore(answers: Readonly<Record<string, string>>): number {
  return QUIZ_QUESTIONS.filter((question) => {
    const chosen = answers[question.id];
    return question.answers.some((answer) => answer.id === chosen && answer.correct);
  }).length;
}

/** "Très bien, vous connaissez la route !" for 4 / 5, and so on. */
export function quizResultMessage(score: number, total: number): string {
  return score * 5 >= total * 4
    ? 'Très bien, vous connaissez la route !'
    : 'Encore un petit effort';
}
