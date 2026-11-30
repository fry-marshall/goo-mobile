import { PlaceholderScreen } from '@/components/placeholder-screen';

export function AccountScreen() {
  return (
    <PlaceholderScreen
      title="Mon compte"
      links={[
        { label: 'Mes voitures', href: '/vehicles' },
        { label: 'Mes gains', href: '/earnings' },
        { label: 'Mes locations', href: '/rentals' },
        { label: 'Mes paiements et reçus', href: '/payments' },
        { label: 'Mon code secret', href: '/account/pin' },
        { label: "Mes numéros pour l'argent", href: '/account/payout-accounts' },
        { label: "Pièce d'identité", href: '/account/identity' },
        { label: 'Vos données et confidentialité', href: '/privacy' },
        { label: 'Empreinte', href: '/biometrics' },
      ]}
    />
  );
}
