import { PlaceholderScreen } from '@/components/placeholder-screen';

export type ShowCodeScreenProps = { rentalId: string };

export function ShowCodeScreen({ rentalId }: ShowCodeScreenProps) {
  return (
    <PlaceholderScreen
      title="Montrez ce code à Kouassi"
      detail={[String(rentalId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: "J'ai les clés", href: '/rentals/demo' }]}
    />
  );
}
