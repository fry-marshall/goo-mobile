import { PlaceholderScreen } from '@/components/placeholder-screen';

export type ApprovedDialogScreenProps = { rentalId: string };

export function ApprovedDialogScreen({ rentalId }: ApprovedDialogScreenProps) {
  return (
    <PlaceholderScreen
      title="Kouassi a dit oui !"
      detail={[String(rentalId ?? '')].filter(Boolean).join(' · ')}
      links={[
        { label: 'Payer', href: '/rentals/demo/pay' },
        { label: 'Plus tard', href: '/' },
      ]}
    />
  );
}
