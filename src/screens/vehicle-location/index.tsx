import { PlaceholderScreen } from '@/components/placeholder-screen';

export type VehicleLocationScreenProps = { vehicleId?: string };

export function VehicleLocationScreen({ vehicleId }: VehicleLocationScreenProps) {
  return (
    <PlaceholderScreen
      title="Où est la voiture ?"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Continuer', href: '/vehicles/new/payout' }]}
    />
  );
}
