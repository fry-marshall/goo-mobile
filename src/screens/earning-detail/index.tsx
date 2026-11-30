import { PlaceholderScreen } from '@/components/placeholder-screen';

export type EarningDetailScreenProps = { id: string };

export function EarningDetailScreen({ id }: EarningDetailScreenProps) {
  return (
    <PlaceholderScreen
      title="Détail du gain"
      detail={[String(id ?? '')].filter(Boolean).join(' · ')}
      links={[{ label: 'Mes gains', href: '/earnings' }]}
    />
  );
}
