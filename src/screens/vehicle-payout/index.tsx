import { PlaceholderScreen } from '@/components/placeholder-screen';

export type VehiclePayoutScreenProps = { vehicleId?: string };

export function VehiclePayoutScreen({ vehicleId }: VehiclePayoutScreenProps) {
  return (
    <PlaceholderScreen
      title="Où recevoir vos gains ?"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Continuer', href: '/vehicles/new/identity' }]}
    />
  );
}
