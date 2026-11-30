import { PlaceholderScreen } from '@/components/placeholder-screen';

export function NewPayoutAccountScreen() {
  return (
    <PlaceholderScreen
      title="Ajouter un numéro"
      links={[{ label: 'Mes numéros', href: '/account/payout-accounts' }]}
    />
  );
}
