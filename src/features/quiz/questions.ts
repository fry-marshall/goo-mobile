// Offline, never from the API (section 11). The 5 questions are written in MOB-14.
export type QuizAnswer = { id: string; label: string; correct: boolean };

export type QuizQuestion = {
  id: string;
  illustration: 'stop' | 'trafficLight' | 'giveWay' | 'noEntry' | 'speedLimit';
  question: string;
  answers: readonly QuizAnswer[];
  explanation: string;
};

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [];
