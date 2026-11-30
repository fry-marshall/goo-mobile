import { PlaceholderScreen } from '@/components/placeholder-screen';

export type CarScreenProps = { id: string };

export function CarScreen({ id }: CarScreenProps) {
  return (
    <PlaceholderScreen
      title="Fiche voiture"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Changer', href: '/search/when?vehicleId=demo' }]}
      signedOutLinks={[{ label: 'Demander', href: '/phone?returnTo=/cars/demo' }]}
      signedInLinks={[
        {
          label: 'Demander',
          href: '/request/identity?vehicleId=demo&startDate=2026-11-27T09:00:00.000Z&days=1&withDriver=false&outsideCity=false',
        },
      ]}
    />
  );
}
