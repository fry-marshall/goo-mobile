import { PlaceholderScreen } from '@/components/placeholder-screen';

export type HandoverScreenProps = { rentalId: string };

export function HandoverScreen({ rentalId }: HandoverScreenProps) {
  return (
    <PlaceholderScreen
      title="Le code de Koffi"
      detail={[String(rentalId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Retour', href: '/owner-rentals/demo' }]}
    />
  );
}
