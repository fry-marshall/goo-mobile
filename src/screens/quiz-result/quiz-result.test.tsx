import { screen, userEvent } from '@testing-library/react-native';

import QuizIntroRoute from '@/app/(public)/quiz/index';
import QuizQuestionsRoute from '@/app/(public)/quiz/questions';
import QuizResultRoute from '@/app/(public)/quiz/result';
import { QUIZ_QUESTIONS, QUIZ_ROUND, type QuizQuestion } from '@/features/quiz/questions';
import { quizResultMessage, quizScore, useQuizStore } from '@/features/quiz/quiz-store';
import { renderRoutes } from '@/test/routes';
import { Text } from '@/components/text';

const QUIZ_ROUTES = {
  index: () => <Text>Accueil</Text>,
  'quiz/index': QuizIntroRoute,
  'quiz/questions': QuizQuestionsRoute,
  'quiz/result': QuizResultRoute,
};

type User = ReturnType<typeof userEvent.setup>;

/** The question on the screen: many sign questions share their text, so the game tells which. */
function shownQuestion(): QuizQuestion {
  const { order, index } = useQuizStore.getState();
  const question = QUIZ_QUESTIONS.find((item) => item.id === order[index]);
  if (!question || screen.queryAllByText(question.question).length === 0) {
    throw new Error('No question of QUIZ_QUESTIONS is on the screen');
  }
  return question;
}

/** Answers the questions of the game, the first `rightCount` right and the others wrong; returns the order. */
async function playQuiz(user: User, rightCount: number): Promise<string[]> {
  const order: string[] = [];
  for (let index = 1; index <= QUIZ_ROUND; index += 1) {
    await screen.findByText(`Question ${index} sur ${QUIZ_ROUND}`);
    const question = shownQuestion();
    order.push(question.id);
    const answer = question.answers.find((item) => item.correct === index <= rightCount);
    await user.press(screen.getByRole('button', { name: answer?.label }));
    await user.press(
      screen.getByRole('button', {
        name: index < QUIZ_ROUND ? 'Question suivante' : 'Voir mon résultat',
      }),
    );
  }
  return order;
}

async function startQuiz() {
  const user = userEvent.setup();
  const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });
  await user.press(screen.getByRole('button', { name: 'Commencer' }));
  return { user, router };
}

describe('11. Highway code — QuizResultScreen', () => {
  describe('says "4 / 5 · Très bien, vous connaissez la route !" depending on the score', () => {
    it('says "8 / 10" and "Très bien, vous connaissez la route !" after 8 right answers', async () => {
      const { user, router } = await startQuiz();

      await playQuiz(user, 8);

      expect(await screen.findByText('8 / 10')).toBeOnTheScreen();
      expect(screen.getByText('Très bien, vous connaissez la route !')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/result');
    });

    it('says "4 / 10" and "Encore un petit effort" after 4 right answers', async () => {
      const { user } = await startQuiz();

      await playQuiz(user, 4);

      expect(await screen.findByText('4 / 10')).toBeOnTheScreen();
      expect(screen.getByText('Encore un petit effort')).toBeOnTheScreen();
      expect(screen.queryByText('Très bien, vous connaissez la route !')).not.toBeOnTheScreen();
    });

    it.each([
      [5, 'Très bien, vous connaissez la route !'],
      [4, 'Très bien, vous connaissez la route !'],
      [3, 'Encore un petit effort'],
      [0, 'Encore un petit effort'],
    ])('gives the message of a score of %i / 5', (score, message) => {
      expect(quizResultMessage(score, 5)).toBe(message);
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

  describe("offers Recommencer and Retour à l'accueil", () => {
    it('"Retour à l\'accueil" goes to the home screen', async () => {
      const { user, router } = await startQuiz();
      await playQuiz(user, QUIZ_ROUND);

      await user.press(await screen.findByRole('button', { name: "Retour à l'accueil" }));

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
    });

    it('"Recommencer" starts again at question 1 with a new score', async () => {
      const { user } = await startQuiz();
      await playQuiz(user, 1);

      await user.press(await screen.findByRole('button', { name: 'Recommencer' }));
      await playQuiz(user, QUIZ_ROUND);

      expect(await screen.findByText(`${QUIZ_ROUND} / ${QUIZ_ROUND}`)).toBeOnTheScreen();
    });
  });

  describe('"Recommencer" asks the questions in another order', () => {
    it('asks other questions, or another order, after "Recommencer"', async () => {
      const { user } = await startQuiz();
      const first = await playQuiz(user, QUIZ_ROUND);

      await user.press(await screen.findByRole('button', { name: 'Recommencer' }));
      const second = await playQuiz(user, QUIZ_ROUND);

      expect(second).toHaveLength(QUIZ_ROUND);
      expect(second).not.toEqual(first);
    });

    it('draws a new game of different questions from the whole bank at each start', () => {
      const ids = new Set(QUIZ_QUESTIONS.map((question) => question.id));

      let previous: readonly string[] = [];
      for (let round = 0; round < 10; round += 1) {
        useQuizStore.getState().start();
        const { order } = useQuizStore.getState();
        expect(order).toHaveLength(QUIZ_ROUND);
        expect(new Set(order).size).toBe(QUIZ_ROUND);
        expect(order.every((id) => ids.has(id))).toBe(true);
        expect(order).not.toEqual(previous);
        previous = order;
      }
    });
  });

  describe('keeps the answers of the game', () => {
    it('keeps the first answer of a question and starts with no answer', () => {
      useQuizStore.getState().start();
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
