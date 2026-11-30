import { PlaceholderScreen } from '@/components/placeholder-screen';

export type PaySheetScreenProps = { rentalId: string };

export function PaySheetScreen({ rentalId }: PaySheetScreenProps) {
  return (
    <PlaceholderScreen
      title="Payer 25 000 F avec"
      detail={[String(rentalId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Wave', href: '/rentals/demo/checkout' }]}
    />
  );
}
