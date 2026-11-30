import { PlaceholderScreen } from '@/components/placeholder-screen';

export type AvailabilityScreenProps = { vehicleId: string };

export function AvailabilityScreen({ vehicleId }: AvailabilityScreenProps) {
  return (
    <PlaceholderScreen
      title="Quand est-elle libre ?"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Retour', href: '/vehicles/demo' }]}
    />
  );
}
