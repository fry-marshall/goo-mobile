import { screen, userEvent } from '@testing-library/react-native';

import { QUIZ_ROUND } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { QUIZ_SERIES } from '@/features/quiz/series';
import { QUIZ_ROUTES, resetQuizProgress } from '@/test/quiz';
import { renderRoutes } from '@/test/routes';

const SERIES_2 = QUIZ_SERIES[1]!;

beforeEach(() => resetQuizProgress());

async function openLesson() {
  const user = userEvent.setup();
  const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });
  await user.press(screen.getByRole('button', { name: /Série 2.*Les panneaux d’interdiction/ }));
  await screen.findByText('Série 2 · Leçon');
  return { user, router };
}

describe('11. Highway code — QuizLessonScreen', () => {
  it('shows the first thing to remember, with its title and its text', async () => {
    await openLesson();
    const first = SERIES_2.lesson[0]!;

    expect(screen.getByText(`À retenir 1 sur ${SERIES_2.lesson.length}`)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: first.title })).toBeOnTheScreen();
    expect(screen.getByText(/interdit quelque chose/)).toBeOnTheScreen();
    expect(screen.queryByText(/\*\*/)).not.toBeOnTheScreen();
  });

  it('goes through the cards with "Suivant", then "Passer au quiz · 8 questions" on the last one', async () => {
    const { user } = await openLesson();

    for (let index = 1; index < SERIES_2.lesson.length; index += 1) {
      await user.press(screen.getByRole('button', { name: 'Suivant' }));
      expect(
        await screen.findByText(`À retenir ${index + 1} sur ${SERIES_2.lesson.length}`),
      ).toBeOnTheScreen();
      expect(
        screen.getByRole('header', { name: SERIES_2.lesson[index]!.title }),
      ).toBeOnTheScreen();
    }

    expect(screen.queryByRole('button', { name: 'Suivant' })).not.toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: `Passer au quiz · ${QUIZ_ROUND} questions` }),
    );
    expect(await screen.findByText(`Question 1 sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
  });

  it('"Retour" on a card goes back to the card before', async () => {
    const { user } = await openLesson();
    await user.press(screen.getByRole('button', { name: 'Suivant' }));
    await screen.findByText(`À retenir 2 sur ${SERIES_2.lesson.length}`);

    await user.press(screen.getByRole('button', { name: 'Retour' }));

    expect(
      await screen.findByText(`À retenir 1 sur ${SERIES_2.lesson.length}`),
    ).toBeOnTheScreen();
  });

  it('"Passer au quiz" at the top starts the quiz of this series at once', async () => {
    const { user, router } = await openLesson();

    await user.press(screen.getByRole('button', { name: 'Passer au quiz' }));

    expect(await screen.findByText(`Question 1 sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
    expect(screen.getByText('Série 2 · Quiz')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/quiz/questions');
  });

  it('asks only questions of this series, 8 different ones', async () => {
    const { user } = await openLesson();
    await user.press(screen.getByRole('button', { name: 'Passer au quiz' }));
    await screen.findByText(`Question 1 sur ${QUIZ_ROUND}`);

    const { order, seriesId } = useQuizStore.getState();
    expect(seriesId).toBe(2);
    expect(order).toHaveLength(QUIZ_ROUND);
    expect(new Set(order).size).toBe(QUIZ_ROUND);
    expect(order.every((id) => SERIES_2.questionIds.includes(id))).toBe(true);
  });
});
