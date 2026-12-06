import { create } from 'zustand';

import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';
import { PASS_SCORE, seriesById } from '@/features/quiz/series';

type QuizState = {
  /** The series of the quiz on screen (1 to 5). */
  seriesId: number;
  order: readonly string[];
  answers: Readonly<Record<string, string>>;
  /** Position in `order` of the question on screen. */
  index: number;
  /** Right answers in a row, shown as « 3 d'affilée ». */
  streak: number;
  /** 10 points a right answer, plus 5 for each answer of a streak. */
  points: number;
  /** Starts the quiz of a series; without one, the same series again. */
  start: (seriesId?: number) => void;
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

// A quiz draws QUIZ_ROUND questions from its series. "Refaire le quiz" must ask other questions
// or another order, so a draw equal to the previous one is drawn again.
function newOrder(seriesId: number, previous: readonly string[]): string[] {
  const ids = seriesById(seriesId)?.questionIds ?? [];
  const size = Math.min(QUIZ_ROUND, ids.length);
  if (ids.length < 2) return [...ids];
  let order = shuffle(ids).slice(0, size);
  while (sameOrder(order, previous)) order = shuffle(ids).slice(0, size);
  return order;
}

function isRight(questionId: string, answerId: string): boolean {
  const question = QUIZ_QUESTIONS.find((item) => item.id === questionId);
  return question?.answers.some((answer) => answer.id === answerId && answer.correct) ?? false;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  seriesId: 1,
  order: [],
  answers: {},
  index: 0,
  streak: 0,
  points: 0,
  start: (seriesId = get().seriesId) =>
    set({
      seriesId,
      order: newOrder(seriesId, get().order),
      answers: {},
      index: 0,
      streak: 0,
      points: 0,
    }),
  answer: (questionId, answerId) => {
    const { answers, streak, points } = get();
    if (answers[questionId] !== undefined) return;
    const right = isRight(questionId, answerId);
    const newStreak = right ? streak + 1 : 0;
    set({
      answers: { ...answers, [questionId]: answerId },
      streak: newStreak,
      points: right ? points + 10 + (newStreak > 1 ? 5 : 0) : points,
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

/** "Série 2 réussie !" from 6 / 8, "Encore un petit effort" below. */
export function quizResultTitle(
  score: number,
  total: number,
  seriesId: number,
  allPassed: boolean,
): string {
  if (score * QUIZ_ROUND < PASS_SCORE * total) return 'Encore un petit effort';
  return allPassed ? 'Bravo, vous avez fini les 5 séries !' : `Série ${seriesId} réussie !`;
}

/** 3 stars from 90 %, 2 from 70 %, 1 from 40 %. */
export function quizStars(score: number, total: number): number {
  if (total === 0) return 0;
  const ratio = score / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return ratio >= 0.4 ? 1 : 0;
}

/** "1 étoile sur 3", "2 étoiles sur 3". */
export function starsLabel(stars: number): string {
  return `${stars} ${stars > 1 ? 'étoiles' : 'étoile'} sur 3`;
}
