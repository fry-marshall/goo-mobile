import { PlaceholderScreen } from '@/components/placeholder-screen';

export type PaymentDetailScreenProps = { id: string };

export function PaymentDetailScreen({ id }: PaymentDetailScreenProps) {
  return (
    <PlaceholderScreen
      title="Détail du paiement"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Payer', href: '/rentals/demo/pay' }]}
    />
  );
}
