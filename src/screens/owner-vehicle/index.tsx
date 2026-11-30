import { PlaceholderScreen } from '@/components/placeholder-screen';

export type OwnerVehicleScreenProps = { id: string };

export function OwnerVehicleScreen({ id }: OwnerVehicleScreenProps) {
  return (
    <PlaceholderScreen
      title="Fiche voiture"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[
        { label: 'Les prix par jour', href: '/vehicles/demo/price' },
        { label: 'Mes disponibilités', href: '/vehicles/demo/availability' },
        { label: 'Photos', href: '/vehicles/demo/photos' },
        { label: 'La voiture', href: '/vehicles/demo/details' },
        { label: 'Où la récupérer', href: '/vehicles/demo/location' },
        { label: 'Gains envoyés sur', href: '/vehicles/demo/payout' },
      ]}
    />
  );
}
