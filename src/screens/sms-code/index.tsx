import { PlaceholderScreen } from '@/components/placeholder-screen';

export function SmsCodeScreen() {
  return (
    <PlaceholderScreen
      title="Code reçu par SMS"
      links={[
        { label: 'Nouveau compte', href: '/profile' },
        { label: 'Code oublié', href: '/choose-pin' },
      ]}
    />
  );
}
