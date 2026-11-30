import { PlaceholderScreen } from '@/components/placeholder-screen';

export function MyVehiclesScreen() {
  return (
    <PlaceholderScreen
      title="Mes voitures"
      links={[
        { label: '+ Ajouter une voiture', href: '/vehicles/new/car' },
        { label: 'Une voiture', href: '/vehicles/demo' },
      ]}
    />
  );
}
