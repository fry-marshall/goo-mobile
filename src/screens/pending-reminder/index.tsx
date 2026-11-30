import { PlaceholderScreen } from '@/components/placeholder-screen';

export function PendingReminderScreen() {
  return (
    <PlaceholderScreen
      title="Une action vous attend"
      links={[
        { label: 'Voir', href: '/rentals' },
        { label: 'Plus tard', href: '/' },
      ]}
    />
  );
}
