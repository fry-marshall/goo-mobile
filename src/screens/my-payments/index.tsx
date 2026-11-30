import { PlaceholderScreen } from '@/components/placeholder-screen';

export function MyPaymentsScreen() {
  return (
    <PlaceholderScreen
      title="Mes paiements"
      links={[{ label: 'Un paiement', href: '/payments/demo' }]}
    />
  );
}
