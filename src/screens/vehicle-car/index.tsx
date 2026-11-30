import { PlaceholderScreen } from '@/components/placeholder-screen';

export type VehicleCarScreenProps = { vehicleId?: string };

export function VehicleCarScreen({ vehicleId }: VehicleCarScreenProps) {
  return (
    <PlaceholderScreen
      title="La voiture"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Continuer', href: '/vehicles/new/price' }]}
    />
  );
}
