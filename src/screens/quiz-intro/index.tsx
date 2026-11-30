import { PlaceholderScreen } from '@/components/placeholder-screen';

export function QuizIntroScreen() {
  return (
    <PlaceholderScreen
      title="Connaissez-vous bien le code de la route ?"
      links={[
        { label: 'Commencer', href: '/quiz/questions' },
        { label: 'Plus tard', href: '/' },
      ]}
    />
  );
}
