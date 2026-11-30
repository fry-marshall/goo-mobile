import { PlaceholderScreen } from '@/components/placeholder-screen';

export function NewVehicleIdentityScreen() {
  return (
    <PlaceholderScreen
      title="Votre pièce d'identité"
      links={[{ label: 'Continuer', href: '/vehicles/new/photos?vehicleId=demo' }]}
    />
  );
}
