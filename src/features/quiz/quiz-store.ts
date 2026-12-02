import { create } from 'zustand';

import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';

type QuizState = {
  order: readonly string[];
  answers: Readonly<Record<string, string>>;
  /** Position in `order` of the question on screen. */
  index: number;
  /** Right answers in a row, for the 🔥 of the game. */
  streak: number;
  /** 10 points a right answer, plus 5 for each answer of a streak. */
  points: number;
  /** The best score of the games played since the app opened. */
  best: number;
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

// A game draws QUIZ_ROUND questions from the whole bank. "Recommencer" must ask other questions
// or another order (section 11), so a draw equal to the previous one is drawn again.
function newOrder(previous: readonly string[]): string[] {
  const ids = QUIZ_QUESTIONS.map((question) => question.id);
  const size = Math.min(QUIZ_ROUND, ids.length);
  if (ids.length < 2) return ids;
  let order = shuffle(ids).slice(0, size);
  while (sameOrder(order, previous)) order = shuffle(ids).slice(0, size);
  return order;
}

function isRight(questionId: string, answerId: string): boolean {
  const question = QUIZ_QUESTIONS.find((item) => item.id === questionId);
  return question?.answers.some((answer) => answer.id === answerId && answer.correct) ?? false;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  order: [],
  answers: {},
  index: 0,
  streak: 0,
  points: 0,
  best: 0,
  start: () => set({ order: newOrder(get().order), answers: {}, index: 0, streak: 0, points: 0 }),
  answer: (questionId, answerId) => {
    const { answers, streak, points, best } = get();
    if (answers[questionId] !== undefined) return;
    const next = { ...answers, [questionId]: answerId };
    const right = isRight(questionId, answerId);
    const newStreak = right ? streak + 1 : 0;
    set({
      answers: next,
      streak: newStreak,
      points: right ? points + 10 + (newStreak > 1 ? 5 : 0) : points,
      best: Math.max(best, quizScore(next)),
    });
  },
  next: () => set((state) => ({ index: state.index + 1 })),
}));

export function quizScore(answers: Readonly<Record<string, string>>): number {
  return QUIZ_QUESTIONS.filter((question) => {
    const chosen = answers[question.id];
    return question.answers.some((answer) => answer.id === chosen && answer.correct);
  }).length;
}

/** "Très bien, vous connaissez la route !" from 8 / 10, and so on. */
export function quizResultMessage(score: number, total: number): string {
  return score * 5 >= total * 4
    ? 'Très bien, vous connaissez la route !'
    : 'Encore un petit effort';
}

/** 3 stars from 9 / 10, 2 from 7 / 10, 1 from 4 / 10. */
export function quizStars(score: number, total: number): number {
  if (total === 0) return 0;
  const ratio = score / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return ratio >= 0.4 ? 1 : 0;
}
