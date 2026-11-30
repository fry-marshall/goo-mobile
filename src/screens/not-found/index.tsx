import { PlaceholderScreen } from '@/components/placeholder-screen';

export function NotFoundScreen() {
  return <PlaceholderScreen title="Page introuvable" links={[{ label: 'Accueil', href: '/' }]} />;
}
