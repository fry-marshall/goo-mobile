import { PlaceholderScreen } from '@/components/placeholder-screen';

export type RateSheetScreenProps = { rentalId: string };

export function RateSheetScreen({ rentalId }: RateSheetScreenProps) {
  return (
    <PlaceholderScreen
      title="Ça s'est bien passé avec Kouassi ?"
      detail={[String(rentalId ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Plus tard', href: '/' }]}
    />
  );
}
