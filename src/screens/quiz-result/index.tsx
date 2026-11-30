import { PlaceholderScreen } from '@/components/placeholder-screen';

export function QuizResultScreen() {
  return (
    <PlaceholderScreen
      title="Résultat"
      links={[
        { label: 'Recommencer', href: '/quiz/questions' },
        { label: "Retour à l'accueil", href: '/' },
      ]}
    />
  );
}
