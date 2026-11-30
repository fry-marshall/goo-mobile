import { PlaceholderScreen } from '@/components/placeholder-screen';

export function ProfileTypeScreen() {
  return (
    <PlaceholderScreen title="Vous êtes…" links={[{ label: 'Continuer', href: '/choose-pin' }]} />
  );
}
