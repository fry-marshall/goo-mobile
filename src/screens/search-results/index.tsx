import { PlaceholderScreen } from '@/components/placeholder-screen';

export function SearchResultsScreen() {
  return (
    <PlaceholderScreen
      title="Voitures libres"
      links={[
        { label: 'Changer', href: '/search/when' },
        { label: 'Lieu', href: '/search/where' },
        { label: 'Filtres', href: '/search/filters' },
        { label: 'Une voiture', href: '/cars/demo' },
      ]}
    />
  );
}
