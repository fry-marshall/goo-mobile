import { PlaceholderScreen } from '@/components/placeholder-screen';

export function PayoutAccountsScreen() {
  return (
    <PlaceholderScreen
      title="Mes numéros"
      links={[{ label: 'Ajouter un numéro', href: '/account/payout-accounts/new' }]}
    />
  );
}
