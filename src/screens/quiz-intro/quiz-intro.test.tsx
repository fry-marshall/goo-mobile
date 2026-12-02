import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';

import QuizIntroRoute from '@/app/(public)/quiz/index';
import QuizQuestionsRoute from '@/app/(public)/quiz/questions';
import QuizResultRoute from '@/app/(public)/quiz/result';
import { QUIZ_QUESTIONS, QUIZ_ROUND, type QuizQuestion } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { renderRoutes, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';
import { Text } from '@/components/text';

const requests = trackRequests();

const QUIZ_ROUTES = {
  index: () => <Text>Accueil</Text>,
  'quiz/index': QuizIntroRoute,
  'quiz/questions': QuizQuestionsRoute,
  'quiz/result': QuizResultRoute,
};

/** The question on the screen: many sign questions share their text, so the game tells which. */
function shownQuestion(): QuizQuestion {
  const { order, index } = useQuizStore.getState();
  const question = QUIZ_QUESTIONS.find((item) => item.id === order[index]);
  if (!question || screen.queryAllByText(question.question).length === 0) {
    throw new Error('No question of QUIZ_QUESTIONS is on the screen');
  }
  return question;
}

afterEach(() => {
  setSignedOut();
  onlineManager.setOnline(true);
});

describe('11. Highway code — QuizIntroScreen', () => {
  describe('the questions are in the app', () => {
    it('has about 100 questions, each with 2 or 3 answers, one right answer and its explanation', () => {
      expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(100);
      for (const question of QUIZ_QUESTIONS) {
        expect(question.question).not.toBe('');
        expect(question.answers.length).toBeGreaterThanOrEqual(2);
        expect(question.answers.length).toBeLessThanOrEqual(3);
        expect(question.answers.filter((answer) => answer.correct)).toHaveLength(1);
        expect(question.explanation).not.toBe('');
        expect(new Set(question.answers.map((answer) => answer.label)).size).toBe(
          question.answers.length,
        );
      }
      expect(new Set(QUIZ_QUESTIONS.map((question) => question.id)).size).toBe(
        QUIZ_QUESTIONS.length,
      );
    });

    it('shows real road signs in most of the questions', () => {
      const signs = QUIZ_QUESTIONS.filter((question) => 'sign' in question.visual);
      expect(signs.length).toBeGreaterThanOrEqual(60);
    });
  });

  describe('is reachable signed in or not', () => {
    it.each([
      ['a visitor', setSignedOut],
      ['a signed-in user', () => setSignedIn()],
    ])('shows the presentation and starts the game for %s', async (_who, setSession) => {
      setSession();
      const user = userEvent.setup();
      await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

      expect(
        screen.getByRole('header', { name: /Connaissez-vous bien\s+le code de la route \?/ }),
      ).toBeOnTheScreen();
      expect(screen.getByText(new RegExp(`${QUIZ_ROUND} questions`))).toBeOnTheScreen();
      expect(screen.getByText(/environ 3 minutes/)).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Commencer' }));

      expect(await screen.findByText(`Question 1 sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
      expect(shownQuestion()).toBeDefined();
    });
  });

  it('"Plus tard" goes back to the home screen', async () => {
    const user = userEvent.setup();
    const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

    await user.press(screen.getByRole('button', { name: 'Plus tard' }));

    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/');
  });

  describe('without any API call, and works offline', () => {
    it('plays a game to the result with no network and no request to the API', async () => {
      await act(() => onlineManager.setOnline(false));
      const user = userEvent.setup();
      const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

      await user.press(screen.getByRole('button', { name: 'Commencer' }));
      for (let index = 1; index <= QUIZ_ROUND; index += 1) {
        expect(await screen.findByText(`Question ${index} sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
        const question = shownQuestion();
        const right = question.answers.find((answer) => answer.correct);
        await user.press(screen.getByRole('button', { name: right?.label }));
        await user.press(
          screen.getByRole('button', {
            name: index < QUIZ_ROUND ? 'Question suivante' : 'Voir mon résultat',
          }),
        );
      }

      expect(
        await screen.findByText(new RegExp(`${QUIZ_ROUND} / ${QUIZ_ROUND}`)),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/result');
      expect(requests).toEqual([]);
    });
  });
});
