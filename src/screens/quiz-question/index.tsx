import { PlaceholderScreen } from '@/components/placeholder-screen';

export function QuizQuestionScreen() {
  return (
    <PlaceholderScreen
      title="Question"
      links={[{ label: 'Voir mon résultat', href: '/quiz/result' }]}
    />
  );
}
