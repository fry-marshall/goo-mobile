import { PlaceholderScreen } from '@/components/placeholder-screen';

export type RentalDetailScreenProps = { id: string };

export function RentalDetailScreen({ id }: RentalDetailScreenProps) {
  return (
    <PlaceholderScreen
      title="Ma location"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[
        { label: 'Payer', href: '/rentals/demo/pay' },
        { label: 'Montrer mon code', href: '/rentals/demo/code' },
        { label: "J'ai rendu la voiture", href: '/rentals/demo/rate' },
        { label: 'Le propriétaire a dit oui', href: '/rentals/demo/approved' },
        { label: 'Voir le reçu', href: '/payments/demo' },
      ]}
    />
  );
}
