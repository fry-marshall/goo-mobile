// Shared by the tests of section 11 (highway code): its routes and a way to play a quiz.
import { screen, type userEvent } from '@testing-library/react-native';

import QuizSeriesRoute from '@/app/(public)/quiz/index';
import QuizLessonRoute from '@/app/(public)/quiz/lesson';
import QuizQuestionsRoute from '@/app/(public)/quiz/questions';
import QuizResultRoute from '@/app/(public)/quiz/result';
import { Text } from '@/components/text';
import { QUIZ_QUESTIONS, QUIZ_ROUND, type QuizQuestion } from '@/features/quiz/questions';
import { useQuizProgressStore } from '@/features/quiz/quiz-progress';
import { useQuizStore } from '@/features/quiz/quiz-store';

export type User = ReturnType<typeof userEvent.setup>;

export const QUIZ_ROUTES = {
  index: () => <Text>Accueil</Text>,
  'quiz/index': QuizSeriesRoute,
  'quiz/lesson': QuizLessonRoute,
  'quiz/questions': QuizQuestionsRoute,
  'quiz/result': QuizResultRoute,
};

/** No series done yet, as on a new phone. */
export function resetQuizProgress(): void {
  useQuizProgressStore.getState().reset();
}

/** The question on the screen: many sign questions share their text, so the game tells which. */
export function shownQuestion(): QuizQuestion {
  const { order, index } = useQuizStore.getState();
  const question = QUIZ_QUESTIONS.find((item) => item.id === order[index]);
  if (!question || screen.queryAllByText(question.question).length === 0) {
    throw new Error('No question of QUIZ_QUESTIONS is on the screen');
  }
  return question;
}

export function rightAnswer(question: QuizQuestion) {
  const answer = question.answers.find((item) => item.correct);
  if (!answer) throw new Error(`Question ${question.id} has no right answer`);
  return answer;
}

export function wrongAnswer(question: QuizQuestion) {
  const answer = question.answers.find((item) => !item.correct);
  if (!answer) throw new Error(`Question ${question.id} has no wrong answer`);
  return answer;
}

/** Answers the 8 questions, the first `rightCount` right and the others wrong; returns the order. */
export async function playQuiz(user: User, rightCount: number): Promise<string[]> {
  const order: string[] = [];
  for (let index = 1; index <= QUIZ_ROUND; index += 1) {
    await screen.findByText(`Question ${index} sur ${QUIZ_ROUND}`);
    const question = shownQuestion();
    order.push(question.id);
    const answer = index <= rightCount ? rightAnswer(question) : wrongAnswer(question);
    await user.press(screen.getByRole('button', { name: answer.label }));
    await user.press(
      screen.getByRole('button', {
        name: index < QUIZ_ROUND ? 'Question suivante' : 'Voir mon résultat',
      }),
    );
  }
  return order;
}
