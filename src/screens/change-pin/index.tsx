import { PlaceholderScreen } from '@/components/placeholder-screen';

export function ChangePinScreen() {
  return (
    <PlaceholderScreen
      title="Mon code secret"
      links={[{ label: 'Mon compte', href: '/account' }]}
    />
  );
}
