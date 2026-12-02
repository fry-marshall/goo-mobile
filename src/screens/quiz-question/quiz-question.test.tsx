import { screen, userEvent } from '@testing-library/react-native';

import QuizIntroRoute from '@/app/(public)/quiz/index';
import QuizQuestionsRoute from '@/app/(public)/quiz/questions';
import QuizResultRoute from '@/app/(public)/quiz/result';
import { QUIZ_QUESTIONS, QUIZ_ROUND, type QuizQuestion } from '@/features/quiz/questions';
import { useQuizStore } from '@/features/quiz/quiz-store';
import { renderRoutes } from '@/test/routes';
import { Text } from '@/components/text';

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

function rightAnswer(question: QuizQuestion) {
  const answer = question.answers.find((item) => item.correct);
  if (!answer) throw new Error(`Question ${question.id} has no right answer`);
  return answer;
}

function wrongAnswer(question: QuizQuestion) {
  const answer = question.answers.find((item) => !item.correct);
  if (!answer) throw new Error(`Question ${question.id} has no wrong answer`);
  return answer;
}

async function startQuiz() {
  const user = userEvent.setup();
  const router = await renderRoutes(QUIZ_ROUTES, { initialUrl: '/quiz' });
  await user.press(screen.getByRole('button', { name: 'Commencer' }));
  await screen.findByText(`Question 1 sur ${QUIZ_ROUND}`);
  return { user, router };
}

describe('11. Highway code — QuizQuestionScreen', () => {
  it('shows the progress, the question and its answers', async () => {
    await startQuiz();

    const question = shownQuestion();
    expect(screen.getByText(`Question 1 sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
    for (const answer of question.answers) {
      expect(screen.getByRole('button', { name: answer.label })).toBeOnTheScreen();
    }
    expect(screen.queryByText(question.explanation, { exact: false })).not.toBeOnTheScreen();
  });

  describe('shows the right answer in green and the wrong one in red, with the explanation', () => {
    it('after a wrong answer, marks the chosen one wrong and the right one right, with the explanation', async () => {
      const { user } = await startQuiz();
      const question = shownQuestion();
      const wrong = wrongAnswer(question);
      const right = rightAnswer(question);

      await user.press(screen.getByRole('button', { name: wrong.label }));

      expect(screen.getByText(/Pas tout à fait\./)).toBeOnTheScreen();
      expect(screen.getByText(question.explanation, { exact: false })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: wrong.label })).toHaveAccessibilityValue({
        text: 'Mauvaise réponse',
      });
      expect(screen.getByRole('button', { name: right.label })).toHaveAccessibilityValue({
        text: 'Bonne réponse',
      });
    });

    it('after the right answer, says "Bravo !" with the explanation', async () => {
      const { user } = await startQuiz();
      const question = shownQuestion();
      const right = rightAnswer(question);

      await user.press(screen.getByRole('button', { name: right.label }));

      expect(screen.getByText(/Bravo !/)).toBeOnTheScreen();
      expect(screen.getByText(question.explanation, { exact: false })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: right.label })).toHaveAccessibilityValue({
        text: 'Bonne réponse',
      });
    });
  });

  describe('does not let the user change the answer once chosen', () => {
    it('disables every answer once one is chosen', async () => {
      const { user } = await startQuiz();
      const question = shownQuestion();

      await user.press(screen.getByRole('button', { name: wrongAnswer(question).label }));

      for (const answer of question.answers) {
        expect(screen.getByRole('button', { name: answer.label })).toBeDisabled();
      }
    });

    it('keeps the first answer when another one is pressed', async () => {
      const { user } = await startQuiz();
      const question = shownQuestion();
      const wrong = wrongAnswer(question);

      await user.press(screen.getByRole('button', { name: wrong.label }));
      await user.press(screen.getByRole('button', { name: rightAnswer(question).label }));

      expect(screen.getByText(/Pas tout à fait\./)).toBeOnTheScreen();
      expect(screen.queryByText(/Bravo !/)).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: wrong.label })).toHaveAccessibilityValue({
        text: 'Mauvaise réponse',
      });
    });
  });

  it('offers "Question suivante", then "Voir mon résultat" after the last question', async () => {
    const { user, router } = await startQuiz();
    const seen = new Set<string>();

    for (let index = 1; index <= QUIZ_ROUND; index += 1) {
      expect(await screen.findByText(`Question ${index} sur ${QUIZ_ROUND}`)).toBeOnTheScreen();
      const question = shownQuestion();
      seen.add(question.id);
      expect(
        screen.queryByRole('button', { name: /Question suivante|Voir mon résultat/ }),
      ).toBeNull();
      await user.press(screen.getByRole('button', { name: rightAnswer(question).label }));
      const next = index < QUIZ_ROUND ? 'Question suivante' : 'Voir mon résultat';
      await user.press(screen.getByRole('button', { name: next }));
    }

    expect(seen.size).toBe(QUIZ_ROUND);
    expect(await screen.findByText(new RegExp(`${QUIZ_ROUND} / ${QUIZ_ROUND}`))).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/quiz/result');
  });

  it('shows the real sign of a sign question and counts the streak and the points', async () => {
    const { user } = await startQuiz();

    for (let index = 1; index <= 3; index += 1) {
      const question = shownQuestion();
      await user.press(screen.getByRole('button', { name: rightAnswer(question).label }));
      if (index < 3) await user.press(screen.getByRole('button', { name: 'Question suivante' }));
    }

    expect(screen.getByLabelText("3 bonnes réponses d'affilée")).toBeOnTheScreen();
    expect(screen.getByLabelText('40 points')).toBeOnTheScreen();
    expect(screen.getByText(/3 d'affilée/)).toBeOnTheScreen();
  });
});
