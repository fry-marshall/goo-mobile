import { PlaceholderScreen } from '@/components/placeholder-screen';

export function MyRentalsScreen() {
  return (
    <PlaceholderScreen
      title="Mes locations"
      links={[
        { label: 'Une location', href: '/rentals/demo' },
        { label: 'Payer', href: '/rentals/demo/pay' },
      ]}
    />
  );
}
