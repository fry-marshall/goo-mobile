import { PlaceholderScreen } from '@/components/placeholder-screen';

export type WhenSheetScreenProps = { vehicleId?: string };

export function WhenSheetScreen({ vehicleId }: WhenSheetScreenProps) {
  return (
    <PlaceholderScreen
      title="Vous prenez la voiture quel jour ?"
      detail={[String(vehicleId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Voir les voitures', href: '/search' }]}
    />
  );
}
