import { PlaceholderScreen } from '@/components/placeholder-screen';

export function IdentityScreen() {
  return (
    <PlaceholderScreen
      title="Pièce d'identité"
      links={[{ label: 'Mon compte', href: '/account' }]}
    />
  );
}
