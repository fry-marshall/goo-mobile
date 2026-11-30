import { PlaceholderScreen } from '@/components/placeholder-screen';

export type OwnerRentalScreenProps = { id: string };

export function OwnerRentalScreen({ id }: OwnerRentalScreenProps) {
  return (
    <PlaceholderScreen
      title="Koffi a votre voiture"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Le client est là', href: '/owner-rentals/demo/handover' }]}
    />
  );
}
