import { PlaceholderScreen } from '@/components/placeholder-screen';

export type CheckoutScreenProps = { rentalId: string; url: string; reference: string };

export function CheckoutScreen({ rentalId, url, reference }: CheckoutScreenProps) {
  return (
    <PlaceholderScreen
      title="Paiement Jeko"
      detail={[String(rentalId ?? ''), String(url ?? ''), String(reference ?? '')]
        .filter(Boolean)
        .join(' · ')}
      links={[{ label: 'Retour de Jeko', href: '/rentals/demo/paid' }]}
    />
  );
}
