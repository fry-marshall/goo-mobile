import { PlaceholderScreen } from '@/components/placeholder-screen';

export function ChoosePinScreen() {
  return (
    <PlaceholderScreen
      title="Choisissez votre code secret"
      links={[{ label: 'Valider', href: '/' }]}
    />
  );
}
