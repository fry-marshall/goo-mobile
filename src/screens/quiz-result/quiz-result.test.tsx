import { screen, userEvent } from '@testing-library/react-native';

import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';
import { useQuizProgressStore } from '@/features/quiz/quiz-progress';
import { quizResultTitle, quizScore, useQuizStore } from '@/features/quiz/quiz-store';
import { QUIZ_SERIES } from '@/features/quiz/series';
import { playQuiz, QUIZ_ROUTES, resetQuizProgress } from '@/test/quiz';
import { renderRoutes } from '@/test/routes';

beforeEach(() => resetQuizProgress());

async function startSeries(id: number) {
  const user = userEvent.setup();
  const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });
  const series = QUIZ_SERIES.find((item) => item.id === id)!;
  await user.press(
    screen.getByRole('button', { name: new RegExp(`Série ${id}.*${series.title}`) }),
  );
  await user.press(await screen.findByRole('button', { name: 'Passer au quiz' }));
  return { user, router };
}

describe('11. Highway code — QuizResultScreen', () => {
  describe('says the score of the series and whether it is passed (6 / 8)', () => {
    it('says "7 / 8" and "Série 1 réussie !" after 7 right answers, and keeps the stars', async () => {
      const { user, router } = await startSeries(1);

      await playQuiz(user, 7);

      expect(await screen.findByText('7 / 8')).toBeOnTheScreen();
      expect(screen.getByText('Série 1 réussie !')).toBeOnTheScreen();
      expect(screen.getByLabelText('2 étoiles sur 3')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/result');
      expect(useQuizProgressStore.getState().best).toEqual({ 1: 7 });
    });

    it('says "5 / 8" and "Encore un petit effort" after 5 right answers', async () => {
      const { user } = await startSeries(1);

      await playQuiz(user, 5);

      expect(await screen.findByText('5 / 8')).toBeOnTheScreen();
      expect(screen.getByText('Encore un petit effort')).toBeOnTheScreen();
      expect(screen.queryByText(/réussie/)).not.toBeOnTheScreen();
    });

    it.each([
      [8, 3, false, 'Série 3 réussie !'],
      [6, 3, false, 'Série 3 réussie !'],
      [5, 3, false, 'Encore un petit effort'],
      [0, 3, false, 'Encore un petit effort'],
      [8, 5, true, 'Bravo, vous avez fini les 5 séries !'],
    ])('gives the title of %i / 8 in series %i (all done: %s)', (score, series, allDone, title) => {
      expect(quizResultTitle(score, QUIZ_ROUND, series, allDone)).toBe(title);
    });

    it('counts the right answers', () => {
      const answers = Object.fromEntries(
        QUIZ_QUESTIONS.map((question, index) => {
          const answer = question.answers.find((item) => item.correct === index < 3);
          return [question.id, answer?.id ?? ''];
        }),
      );

      expect(quizScore(answers)).toBe(3);
    });
  });

  describe('leads to the next series once passed', () => {
    it('"Série suivante" opens the lesson of series 2', async () => {
      const { user, router } = await startSeries(1);
      await playQuiz(user, QUIZ_ROUND);

      await user.press(await screen.findByRole('button', { name: 'Série suivante' }));

      expect(await screen.findByText('Série 2 · Leçon')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/lesson');
    });

    it('says the 5 series are done after the last one', async () => {
      for (const series of QUIZ_SERIES.slice(0, 4)) {
        useQuizProgressStore.getState().record(series.id, 8);
      }
      const { user } = await startSeries(5);
      await playQuiz(user, QUIZ_ROUND);

      expect(await screen.findByText('Bravo, vous avez fini les 5 séries !')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Série suivante' })).not.toBeOnTheScreen();
    });
  });

  describe('offers to read the lesson again when the series is not passed', () => {
    it('"Revoir la leçon" opens the lesson of the same series', async () => {
      const { user } = await startSeries(3);
      await playQuiz(user, 2);

      await user.press(await screen.findByRole('button', { name: 'Revoir la leçon' }));

      expect(await screen.findByText('Série 3 · Leçon')).toBeOnTheScreen();
      expect(screen.getByText(/À retenir 1 sur/)).toBeOnTheScreen();
    });

    it('"Retour" on the lesson opened again goes back to the list at the first tap', async () => {
      const { user, router } = await startSeries(3);
      await playQuiz(user, 2);
      await user.press(await screen.findByRole('button', { name: 'Revoir la leçon' }));
      await screen.findByText('Série 3 · Leçon');

      await user.press(screen.getByRole('button', { name: 'Retour' }));

      expect(await screen.findByText('Code de la route')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz');
    });

    it('"Toutes les séries" goes back to the list, with the score of the series', async () => {
      const { user, router } = await startSeries(3);
      await playQuiz(user, 2);

      await user.press(await screen.findByRole('button', { name: 'Toutes les séries' }));

      expect(
        await screen.findByLabelText(`Série 3 : 2 / ${QUIZ_ROUND}, 0 étoile sur 3`),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz');
    });
  });

  describe('"Refaire le quiz" asks the questions of the series again, in another order', () => {
    it('starts again at question 1 with a new score and keeps the best one', async () => {
      const { user } = await startSeries(1);
      await playQuiz(user, QUIZ_ROUND);

      await user.press(await screen.findByRole('button', { name: 'Refaire le quiz' }));
      await playQuiz(user, 1);

      expect(await screen.findByText(`1 / ${QUIZ_ROUND}`)).toBeOnTheScreen();
      expect(screen.getByText(`${QUIZ_ROUND}/${QUIZ_ROUND}`)).toBeOnTheScreen();
      expect(useQuizProgressStore.getState().best).toEqual({ 1: QUIZ_ROUND });
    });

    it('draws a new set of 8 questions of the series at each start', () => {
      const series = QUIZ_SERIES[0]!;

      let previous: readonly string[] = [];
      for (let round = 0; round < 10; round += 1) {
        useQuizStore.getState().start(series.id);
        const { order } = useQuizStore.getState();
        expect(order).toHaveLength(QUIZ_ROUND);
        expect(new Set(order).size).toBe(QUIZ_ROUND);
        expect(order.every((id) => series.questionIds.includes(id))).toBe(true);
        expect(order).not.toEqual(previous);
        previous = order;
      }
    });
  });

  describe('keeps the answers of the game', () => {
    it('keeps the first answer of a question and starts with no answer', () => {
      useQuizStore.getState().start(1);
      const [firstId] = useQuizStore.getState().order;
      const question = QUIZ_QUESTIONS.find((item) => item.id === firstId);
      const [one, two] = question?.answers ?? [];
      expect(useQuizStore.getState().answers).toEqual({});

      useQuizStore.getState().answer(firstId ?? '', one?.id ?? '');
      useQuizStore.getState().answer(firstId ?? '', two?.id ?? '');

      expect(useQuizStore.getState().answers).toEqual({ [firstId ?? '']: one?.id });
    });
  });
});
