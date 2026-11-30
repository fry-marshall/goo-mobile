// Offline, never from the API (section 11).
export type QuizAnswer = { id: string; label: string; correct: boolean };

export type QuizIllustration = 'stop' | 'trafficLight' | 'seatBelt' | 'phone' | 'danger';

export type QuizQuestion = {
  id: string;
  illustration: QuizIllustration;
  question: string;
  answers: readonly QuizAnswer[];
  explanation: string;
};

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'stop',
    illustration: 'stop',
    question: 'Vous voyez ce panneau. Que faites-vous ?',
    answers: [
      { id: 'slow-down', label: 'Je ralentis et je passe', correct: false },
      {
        id: 'full-stop',
        label: "Je m'arrête complètement, puis je repars si c'est libre",
        correct: true,
      },
      { id: 'horn', label: 'Je klaxonne et je passe', correct: false },
    ],
    explanation: 'STOP veut dire arrêt complet, même si personne ne vient.',
  },
  {
    id: 'orange-light',
    illustration: 'trafficLight',
    question: "Le feu passe à l'orange. Vous…",
    answers: [
      { id: 'speed-up', label: 'Accélérez pour passer avant le rouge', correct: false },
      { id: 'stop', label: 'Vous arrêtez, si vous pouvez le faire sans danger', correct: true },
    ],
    explanation: "L'orange veut dire : arrêtez-vous. On ne passe que si freiner serait dangereux.",
  },
  {
    id: 'seat-belt',
    illustration: 'seatBelt',
    question: 'Qui doit mettre la ceinture ?',
    answers: [
      { id: 'driver', label: 'Seulement le conducteur', correct: false },
      { id: 'front', label: 'Le conducteur et le passager de devant', correct: false },
      { id: 'everyone', label: 'Tout le monde dans la voiture', correct: true },
    ],
    explanation: "Devant comme derrière, tout le monde s'attache.",
  },
  {
    id: 'phone',
    illustration: 'phone',
    question: 'Pouvez-vous téléphoner en conduisant, téléphone à la main ?',
    answers: [
      { id: 'short', label: "Oui, si c'est court", correct: false },
      { id: 'never', label: 'Non, jamais', correct: true },
    ],
    explanation: "Téléphone en main au volant : c'est interdit et dangereux.",
  },
  {
    id: 'danger-sign',
    illustration: 'danger',
    question: 'Que veut dire un panneau en triangle avec un bord rouge ?',
    answers: [
      { id: 'danger', label: 'Attention, danger : soyez prudent', correct: true },
      { id: 'no-entry', label: 'Interdit de passer', correct: false },
      { id: 'parking', label: 'Parking autorisé', correct: false },
    ],
    explanation: 'Le triangle rouge annonce un danger : virage, travaux, école…',
  },
];
