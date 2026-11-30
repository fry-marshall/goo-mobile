import { PlaceholderScreen } from '@/components/placeholder-screen';
import type { RentalRequestDraft } from '@/features/rentals/rental-request';

export type RequestIdentityScreenProps = { request: RentalRequestDraft };

export function RequestIdentityScreen({ request }: RequestIdentityScreenProps) {
  return (
    <PlaceholderScreen
      title="Votre pièce d'identité"
      detail={[JSON.stringify(request)].filter(Boolean).join(' · ')}
      links={[{ label: 'Plus tard, envoyer ma demande', href: '/' }]}
    />
  );
}
