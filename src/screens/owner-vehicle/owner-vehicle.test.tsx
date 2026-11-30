import { screen } from '@testing-library/react-native';
import { http } from 'msw';

import OwnerVehicleRoute from '@/app/(private)/vehicles/[id]/index';
import type { VehicleDetailResponseDtoListingState } from '@/api/generated/model';
import { api, ok } from '@/test/envelope';
import { makeOwnerVehicleDetail } from '@/test/factories/vehicle';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';

const ROUTES = { 'vehicles/[id]/index': OwnerVehicleRoute };

function stateOfApi(listingState: VehicleDetailResponseDtoListingState) {
  server.use(
    http.get(api('/vehicles/:id'), () =>
      ok(makeOwnerVehicleDetail({ id: 'vehicle-new', listing_state: listingState })),
    ),
  );
}

beforeEach(() => {
  setSignedIn();
});

describe('7. Manage your cars — OwnerVehicleScreen', () => {
  it.todo(
    'sends is_paused = true when "Elle peut être louée" is switched off and shows "En pause"',
  );
  it.todo('applies a change (prices, photos, car, place, earnings) at once, without a new review');
  it.todo('asks "Les clients ne la verront plus…" before deleting');
  it.todo('on a 409, says "Pas possible pour l\'instant" and offers "La mettre en pause"');

  // Criterion of MOB-9 (section 6): the car page right after "Mettre ma voiture en ligne" or "Plus tard".
  describe('after the car is sent, says "GoO vérifie votre voiture · En général moins de 24 h"; without photos, "Photos à ajouter"', () => {
    it('says "GoO vérifie votre voiture · En général moins de 24 h" while in review', async () => {
      stateOfApi('in_review');
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new' });

      expect(await screen.findByText(/GoO vérifie votre voiture/)).toBeOnTheScreen();
      expect(screen.getByText(/En général moins de 24 h/)).toBeOnTheScreen();
    });

    it('says "Photos à ajouter" for a car without its 4 photos', async () => {
      stateOfApi('photos_missing');
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new' });

      expect(await screen.findByText(/Photos à ajouter/)).toBeOnTheScreen();
      expect(screen.queryByText(/GoO vérifie votre voiture/)).not.toBeOnTheScreen();
    });
  });
});
