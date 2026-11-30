import { PlaceholderScreen } from '@/components/placeholder-screen';

export function HomeScreen() {
  return (
    <PlaceholderScreen
      title="GoO"
      links={[
        { label: 'Trouver une voiture', href: '/search/when' },
        { label: 'Voitures libres', href: '/search' },
        { label: 'Première ouverture', href: '/location-intro' },
        { label: 'Se connecter', href: '/phone' },
        { label: 'Code de la route', href: '/quiz' },
        { label: 'Confidentialité', href: '/privacy' },
      ]}
      signedInLinks={[
        { label: 'Locations', href: '/rentals' },
        { label: 'Demandes', href: '/requests' },
        { label: 'Mes voitures', href: '/vehicles' },
        { label: 'Mes gains', href: '/earnings' },
        { label: 'Mes paiements', href: '/payments' },
        { label: 'Mon compte', href: '/account' },
        { label: 'Rappel', href: '/reminder' },
        { label: 'Empreinte', href: '/biometrics' },
      ]}
    />
  );
}
