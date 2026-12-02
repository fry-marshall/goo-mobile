import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';

import QuizIntroRoute from '@/app/(public)/quiz/index';
import QuizQuestionsRoute from '@/app/(public)/quiz/questions';
import QuizResultRoute from '@/app/(public)/quiz/result';
import { QUIZ_QUESTIONS, type QuizQuestion } from '@/features/quiz/questions';
import { renderRoutes, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';
import { Text } from '@/components/text';

const requests = trackRequests();

const QUIZ_ROUTES = {
  index: () => <Text>Accueil</Text>,
  'quiz/index': QuizIntroRoute,
  'quiz/questions': QuizQuestionsRoute,
  'quiz/result': QuizResultRoute,
};

function shownQuestion(): QuizQuestion {
  const question = QUIZ_QUESTIONS.find((item) => screen.queryByText(item.question) !== null);
  if (!question) throw new Error('No question of QUIZ_QUESTIONS is on the screen');
  return question;
}

afterEach(() => {
  setSignedOut();
  onlineManager.setOnline(true);
});

describe('11. Highway code — QuizIntroScreen', () => {
  describe('the questions are in the app', () => {
    it('has 5 questions, each with 2 or 3 answers, one right answer and its explanation', () => {
      expect(QUIZ_QUESTIONS).toHaveLength(5);
      for (const question of QUIZ_QUESTIONS) {
        expect(question.question).not.toBe('');
        expect(question.answers.length).toBeGreaterThanOrEqual(2);
        expect(question.answers.length).toBeLessThanOrEqual(3);
        expect(question.answers.filter((answer) => answer.correct)).toHaveLength(1);
        expect(question.explanation).not.toBe('');
      }
      expect(new Set(QUIZ_QUESTIONS.map((question) => question.id)).size).toBe(5);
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
      expect(screen.getByText(/5 questions/)).toBeOnTheScreen();
      expect(screen.getByText(/environ 2 minutes/)).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Commencer' }));

      expect(await screen.findByText('Question 1 sur 5')).toBeOnTheScreen();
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
    it('plays the 5 questions to the result with no network and no request to the API', async () => {
      await act(() => onlineManager.setOnline(false));
      const user = userEvent.setup();
      const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

      await user.press(screen.getByRole('button', { name: 'Commencer' }));
      for (let index = 1; index <= 5; index += 1) {
        expect(await screen.findByText(`Question ${index} sur 5`)).toBeOnTheScreen();
        const question = shownQuestion();
        const right = question.answers.find((answer) => answer.correct);
        await user.press(screen.getByRole('button', { name: right?.label }));
        await user.press(
          screen.getByRole('button', {
            name: index < 5 ? 'Question suivante' : 'Voir mon résultat',
          }),
        );
      }

      expect(await screen.findByText(/5 \/ 5/)).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/result');
      expect(requests).toEqual([]);
    });
  });
});
