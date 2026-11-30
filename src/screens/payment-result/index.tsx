import { PlaceholderScreen } from '@/components/placeholder-screen';

export type PaymentResultScreenProps = { rentalId: string; reference: string };

export function PaymentResultScreen({ rentalId, reference }: PaymentResultScreenProps) {
  return (
    <PlaceholderScreen
      title="Payé avec Wave"
      detail={[String(rentalId ?? ''), String(reference ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Ma location', href: '/rentals/demo' }]}
    />
  );
}
