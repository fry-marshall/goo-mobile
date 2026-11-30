import { PlaceholderScreen } from '@/components/placeholder-screen';

export type PinSignInScreenProps = { mode: 'signIn' | 'unlock' };

export function PinSignInScreen({ mode }: PinSignInScreenProps) {
  return (
    <PlaceholderScreen
      title="Bonjour Awa"
      detail={[String(mode ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Code oublié ?', href: '/sms-code' }]}
    />
  );
}
