import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';

import { QUIZ_QUESTIONS, QUIZ_ROUND } from '@/features/quiz/questions';
import { useQuizProgressStore } from '@/features/quiz/quiz-progress';
import { QUIZ_SERIES } from '@/features/quiz/series';
import { playQuiz, QUIZ_ROUTES, resetQuizProgress } from '@/test/quiz';
import { renderRoutes, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';

const requests = trackRequests();

beforeEach(() => resetQuizProgress());

afterEach(() => {
  setSignedOut();
  onlineManager.setOnline(true);
});

describe('11. Highway code — QuizSeriesScreen', () => {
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

  describe('lists the 5 series, signed in or not', () => {
    it.each([
      ['a visitor', setSignedOut],
      ['a signed-in user', () => setSignedIn()],
    ])('shows the 5 series and "Commencer : série 1" to %s', async (_who, setSession) => {
      setSession();
      await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

      expect(screen.getByRole('header', { name: 'Code de la route' })).toBeOnTheScreen();
      for (const series of QUIZ_SERIES) {
        expect(
          screen.getByRole('button', { name: new RegExp(`Série ${series.id}.*${series.title}`) }),
        ).toBeOnTheScreen();
      }
      expect(screen.getByText('0 réussie sur 5')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Commencer : série 1' })).toBeOnTheScreen();
    });
  });

  it('opens the lesson of any series: they are all open', async () => {
    const user = userEvent.setup();
    const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

    await user.press(screen.getByRole('button', { name: /Série 4.*Qui passe en premier/ }));

    expect(await screen.findByText('Série 4 · Leçon')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/quiz/lesson');
  });

  it('shows the stars of each series and puts forward the next one to do', async () => {
    useQuizProgressStore.getState().record(1, 8);
    useQuizProgressStore.getState().record(2, 5);
    await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

    expect(screen.getByText('1 réussie sur 5')).toBeOnTheScreen();
    expect(screen.getByLabelText('Série 1 réussie, 3 étoiles sur 3')).toBeOnTheScreen();
    expect(screen.getByLabelText(`Série 2 : 5 / ${QUIZ_ROUND}, 1 étoile sur 3`)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Continuer : série 2' })).toBeOnTheScreen();
  });

  it('says the state of each series to the screen reader on the row itself', async () => {
    useQuizProgressStore.getState().record(1, 8);
    useQuizProgressStore.getState().record(2, 5);
    await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

    expect(
      screen.getByRole('button', {
        name: 'Série 1, Les panneaux de danger, réussie, 3 étoiles sur 3',
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: `Série 2, Les panneaux d’interdiction, ${'5'} / ${QUIZ_ROUND}, 1 étoile sur 3`,
      }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Série 3, Les panneaux bleus' })).toBeOnTheScreen();
  });

  it('offers to go over everything again once the 5 series are passed', async () => {
    for (const series of QUIZ_SERIES) useQuizProgressStore.getState().record(series.id, 7);
    await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

    expect(screen.getByText('5 réussies sur 5')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tout revoir depuis la série 1' })).toBeOnTheScreen();
  });

  it('keeps the best score of a series, never a lower one', () => {
    const { record } = useQuizProgressStore.getState();
    record(3, 7);
    record(3, 4);
    expect(useQuizProgressStore.getState().best).toEqual({ 3: 7 });
  });

  describe('without any API call, and works offline', () => {
    it('plays a series, lesson then quiz, to the result with no network and no request to the API', async () => {
      await act(() => onlineManager.setOnline(false));
      const user = userEvent.setup();
      const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });

      await user.press(screen.getByRole('button', { name: 'Commencer : série 1' }));
      await user.press(await screen.findByRole('button', { name: 'Passer au quiz' }));
      await playQuiz(user, QUIZ_ROUND);

      expect(
        await screen.findByText(new RegExp(`${QUIZ_ROUND} / ${QUIZ_ROUND}`)),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/quiz/result');
      expect(requests).toEqual([]);
    });
  });
});
