import { PlaceholderScreen } from '@/components/placeholder-screen';

export function LocationIntroScreen() {
  return (
    <PlaceholderScreen
      title="Voir les voitures près de chez vous"
      links={[
        { label: 'Autoriser ma position', href: '/' },
        { label: 'Plus tard', href: '/' },
      ]}
    />
  );
}
