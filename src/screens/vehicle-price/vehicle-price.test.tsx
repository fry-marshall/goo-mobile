import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PriceRoute from '@/app/(private)/vehicles/new/price';
import type { OwnerPreviewResponseDto } from '@/api/generated/model';
import { useNewVehicleStore, type VehiclePrices } from '@/features/vehicles/new-vehicle-store';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  'vehicles/new/price': PriceRoute,
  'vehicles/new/location': () => <Text>Où est la voiture ?</Text>,
};

const NO_PRICES: VehiclePrices = {
  dailyPrice: null,
  dailyPriceOutside: null,
  dailyPriceDriver: null,
  dailyPriceDriverOutside: null,
};

// RNTL normalises the no-break spaces of formatAmount into plain spaces.
function amount(value: number): RegExp {
  return new RegExp(formatAmount(value).replace(/\s/g, '\\s'));
}

/** Amounts the app could not compute itself: 15 % of 30 000 F is 4 500 F, not 4 499 F. */
const ODD_PREVIEW: OwnerPreviewResponseDto = {
  rate: 0.15,
  daily_price: { client_pays: 30000, platform_fee: 4499, owner_receives: 25501 },
};

const D039_PREVIEW: OwnerPreviewResponseDto = {
  rate: 0.15,
  daily_price: { client_pays: 30000, platform_fee: 4500, owner_receives: 25500 },
  daily_price_driver: { client_pays: 40000, platform_fee: 4500, owner_receives: 35500 },
};

function previewOfApi(preview: OwnerPreviewResponseDto) {
  server.use(http.get(api('/pricing/owner-preview'), () => ok(preview)));
}

async function openPrice(prices: Partial<VehiclePrices> = {}) {
  useNewVehicleStore.getState().update({ prices: { ...NO_PRICES, ...prices } });
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles/new/price' });
  await screen.findByText('Votre prix');
  return { user, app };
}

/** The price field of an offer; the offer is ticked first when its field is hidden. */
async function priceField(
  user: ReturnType<typeof userEvent.setup>,
  offer: string,
  placeholder: string,
) {
  const field = screen.queryByPlaceholderText(placeholder);
  if (field) return field;
  await user.press(screen.getByRole(/^(button|checkbox)$/, { name: new RegExp(offer) }));
  return screen.findByPlaceholderText(placeholder);
}

beforeEach(() => {
  setSignedIn();
  useNewVehicleStore.getState().reset();
});

describe('6. Put your car on GoO — VehiclePriceScreen', () => {
  describe('shows "Le client paie / GoO garde / Vous recevez" from GET /pricing/owner-preview, never computed in the app', () => {
    it('asks the API for the preview of the typed price', async () => {
      previewOfApi(ODD_PREVIEW);
      const { user } = await openPrice();

      await user.type(await priceField(user, 'Le client conduit lui-même', 'Ex. 25 000'), '30000');

      await waitFor(() =>
        expect(
          requestsTo(requests, 'GET', '/pricing/owner-preview').some(
            (request) => request.url.searchParams.get('daily_price') === '30000',
          ),
        ).toBe(true),
      );
    });

    it('shows the amounts of the API', async () => {
      previewOfApi(ODD_PREVIEW);
      await openPrice({ dailyPrice: 30000 });

      expect(await screen.findByText('Le client paie')).toBeOnTheScreen();
      expect(screen.getByText(/GoO garde/)).toBeOnTheScreen();
      expect(screen.getByText('Vous recevez')).toBeOnTheScreen();
      expect(screen.getByText(amount(4499))).toBeOnTheScreen();
      expect(screen.getByText(amount(25501))).toBeOnTheScreen();
      expect(screen.queryByText(amount(25500))).not.toBeOnTheScreen();
    });

    it('keeps the typed price in the draft of the 5 steps', async () => {
      previewOfApi(ODD_PREVIEW);
      const { user } = await openPrice();

      await user.type(await priceField(user, 'Le client conduit lui-même', 'Ex. 25 000'), '30000');

      expect(useNewVehicleStore.getState().prices.dailyPrice).toBe(30000);
    });

    it('keeps "Continuer" grey without any price', async () => {
      previewOfApi(ODD_PREVIEW);
      await openPrice();

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled();
    });

    it('turns "Continuer" on with one price, then opens the place', async () => {
      previewOfApi(ODD_PREVIEW);
      const { user, app } = await openPrice({ dailyPrice: 30000 });

      await screen.findByText(amount(25501));
      await user.press(screen.getByRole('button', { name: 'Continuer' }));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/location'));
    });
  });

  describe('with a driver, says "Nous ne prenons pas de pourcentage sur le gain du chauffeur"', () => {
    it('shows what the owner receives with a driver, from the API (D-039)', async () => {
      previewOfApi(D039_PREVIEW);
      await openPrice({ dailyPrice: 30000, dailyPriceDriver: 40000 });

      expect(await screen.findByText(amount(35500))).toBeOnTheScreen();
      expect(
        screen.getByText(
          /pourcentage sur le gain du chauffeur : les 10\s000 F sont pour vous en entier/,
        ),
      ).toBeOnTheScreen();
    });

    it('sends both prices to the preview', async () => {
      previewOfApi(D039_PREVIEW);
      await openPrice({ dailyPrice: 30000, dailyPriceDriver: 40000 });

      await screen.findByText(amount(35500));
      const last = requestsTo(requests, 'GET', '/pricing/owner-preview').at(-1);
      expect(last?.url.searchParams.get('daily_price')).toBe('30000');
      expect(last?.url.searchParams.get('daily_price_driver')).toBe('40000');
    });

    it('does not say it without a driver price', async () => {
      previewOfApi(ODD_PREVIEW);
      await openPrice({ dailyPrice: 30000 });

      await screen.findByText(amount(25501));
      expect(screen.queryByText(/gain du chauffeur/)).not.toBeOnTheScreen();
    });
  });

  it.todo('offers "Autre prix si le client sort de la ville" in each offer');

  it('ticking « Avec votre chauffeur » never ticks its price outside the city (recette 2/12)', async () => {
    previewOfApi(ODD_PREVIEW);
    const { user } = await openPrice({ dailyPrice: 30000 });

    await user.press(screen.getByRole('checkbox', { name: 'Avec votre chauffeur' }));

    expect(
      await screen.findByRole('checkbox', {
        name: 'Autre prix si le client sort de la ville, avec chauffeur',
      }),
    ).not.toBeChecked();
  });
});
