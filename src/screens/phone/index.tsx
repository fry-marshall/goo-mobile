import { PlaceholderScreen } from '@/components/placeholder-screen';

export type PhoneScreenProps = { returnTo?: string };

export function PhoneScreen({ returnTo }: PhoneScreenProps) {
  return (
    <PlaceholderScreen
      title="Votre numéro"
      detail={[String(returnTo ?? '')].filter(Boolean).join(' · ')}
      links={[
        { label: 'Compte connu', href: '/pin' },
        { label: 'Nouveau numéro', href: '/sms-code' },
      ]}
    />
  );
}
