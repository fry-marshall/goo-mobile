import { PlaceholderScreen } from '@/components/placeholder-screen';

export type VehiclePhotosScreenProps = { vehicleId: string; mode: 'create' | 'edit' };

export function VehiclePhotosScreen({ vehicleId, mode }: VehiclePhotosScreenProps) {
  return (
    <PlaceholderScreen
      title="Les photos"
      detail={[String(vehicleId ?? ''), String(mode ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Mettre ma voiture en ligne', href: '/vehicles/demo' }]}
    />
  );
}
