import { screen } from '@testing-library/react-native';

import PrivacyRoute from '@/app/(public)/privacy';
import { renderRoutes } from '@/test/routes';
import { Text } from '@/components/text';

const ROUTES = { privacy: PrivacyRoute, index: () => <Text>Accueil</Text> };

async function openPrivacy() {
  await renderRoutes(ROUTES, { initialUrl: '/privacy' });
}

// The texts themselves are validated by Shallmar before publication (law n° 2013-450): the
// tests only hold the 4 points, the links and the mention of the law.
describe('10. My account — PrivacyScreen', () => {
  describe('shows the 4 points and the mention of law n° 2013-450 (ARTCI); texts validated by Shallmar before publication', () => {
    it.each([/ce que nous gardons/i, /pourquoi/i, /ce que nous ne faisons jamais/i, /vos droits/i])(
      'shows the point %s',
      async (point) => {
        await openPrivacy();

        expect(await screen.findByText(point)).toBeOnTheScreen();
      },
    );

    it('mentions law n° 2013-450 and the ARTCI', async () => {
      await openPrivacy();

      expect(await screen.findByText(/loi n° 2013-450/)).toBeOnTheScreen();
      expect(screen.getByText(/ARTCI/)).toBeOnTheScreen();
    });

    it('offers "Lire la politique complète" and "Conditions d\'utilisation"', async () => {
      await openPrivacy();

      expect(await screen.findByText('Lire la politique complète')).toBeOnTheScreen();
      expect(screen.getByText("Conditions d'utilisation")).toBeOnTheScreen();
    });
  });
});
