import { PlaceholderScreen } from '@/components/placeholder-screen';

export type VehiclePriceScreenProps = { vehicleId?: string };

export function VehiclePriceScreen({ vehicleId }: VehiclePriceScreenProps) {
  return (
    <PlaceholderScreen
      title="Votre prix"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Continuer', href: '/vehicles/new/location' }]}
    />
  );
}
