import { PlaceholderScreen } from '@/components/placeholder-screen';

export function WhereSheetScreen() {
  return (
    <PlaceholderScreen
      title="Où voulez-vous la voiture ?"
      links={[{ label: 'Valider', href: '/search' }]}
    />
  );
}
