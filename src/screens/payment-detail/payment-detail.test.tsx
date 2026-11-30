import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PaymentRoute from '@/app/(private)/payments/[id]';
import { sharePdf } from '@/lib/share-file';
import { api, fail, ok, pdf } from '@/test/envelope';
import { makeRenterPayment, makeRenterPayments } from '@/test/factories/payment';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

// The share sheet of the phone (expo-file-system + expo-sharing) is native.
jest.mock('@/lib/share-file', () => ({ sharePdf: jest.fn(() => Promise.resolve()) }));

const mockSharePdf = jest.mocked(sharePdf);

const requests = trackRequests();

const ROUTES = { 'payments/[id]': PaymentRoute };

function paymentOfApi(id: string, reference: string) {
  server.use(
    http.get(api('/payments/me'), () =>
      ok(makeRenterPayments({ payments: [makeRenterPayment({ id, reference })] })),
    ),
  );
}

async function openPayment(id = 'payment-1') {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: `/payments/${id}` });
  return { user, app };
}

function downloadButton() {
  return screen.findByRole('button', { name: 'Télécharger le reçu' });
}

beforeEach(() => {
  setSignedIn();
  mockSharePdf.mockClear();
});

describe('5. My rentals and my payments — PaymentDetailScreen', () => {
  describe('downloads the PDF of the API, then opens or shares it (WhatsApp, files)', () => {
    it('downloads the receipt of this payment from the API', async () => {
      paymentOfApi('payment-9', 'RK-PAY-0009');
      const { user } = await openPayment('payment-9');

      await user.press(await downloadButton());

      await waitFor(() =>
        expect(requestsTo(requests, 'GET', '/payments/payment-9/receipt')).toHaveLength(1),
      );
    });

    it('opens the share sheet with the PDF of the API', async () => {
      paymentOfApi('payment-9', 'RK-PAY-0009');
      const { user } = await openPayment('payment-9');

      await user.press(await downloadButton());

      await waitFor(() => expect(mockSharePdf).toHaveBeenCalledTimes(1));
      const [, file] = mockSharePdf.mock.calls[0] ?? [];
      expect(file).toBeInstanceOf(Blob);
    });
  });

  describe('disables the button while downloading; on failure, shows a message and "Réessayer"', () => {
    it('greys the button while the PDF downloads', async () => {
      let release: () => void = () => undefined;
      const answered = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http.get(api('/payments/:id/receipt'), async () => {
          await answered;
          return pdf('receipt-RK-PAY-0001.pdf');
        }),
      );
      const { user } = await openPayment();

      await user.press(await downloadButton());

      await waitFor(() =>
        expect(screen.getByRole('button', { name: /Télécharger le reçu/ })).toBeDisabled(),
      );
      release();
      await waitFor(() => expect(mockSharePdf).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Télécharger le reçu' })).toBeEnabled(),
      );
    });

    it('shows a message and "Réessayer" when the download fails, and shares nothing', async () => {
      server.use(http.get(api('/payments/:id/receipt'), () => fail(500, 'Internal server error')));
      const { user } = await openPayment();

      await user.press(await downloadButton());

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
      expect(mockSharePdf).not.toHaveBeenCalled();
    });

    it('"Réessayer" downloads the receipt again and shares it', async () => {
      let calls = 0;
      server.use(
        http.get(api('/payments/:id/receipt'), () => {
          calls += 1;
          return calls === 1 ? fail(500, 'Internal server error') : pdf('receipt-RK-PAY-0001.pdf');
        }),
      );
      const { user } = await openPayment();

      await user.press(await downloadButton());
      await user.press(await screen.findByRole('button', { name: 'Réessayer' }));

      await waitFor(() => expect(mockSharePdf).toHaveBeenCalledTimes(1));
      expect(requestsTo(requests, 'GET', '/payments/payment-1/receipt')).toHaveLength(2);
    });
  });

  describe('uses the payment reference as the receipt number (D-017)', () => {
    it('shows the reference as the receipt number', async () => {
      paymentOfApi('payment-9', 'RK-PAY-0009');
      await openPayment('payment-9');

      expect(await screen.findByText(/RK-PAY-0009/)).toBeOnTheScreen();
    });

    it('names the shared file after the reference', async () => {
      paymentOfApi('payment-9', 'RK-PAY-0009');
      const { user } = await openPayment('payment-9');

      await user.press(await downloadButton());

      await waitFor(() => expect(mockSharePdf).toHaveBeenCalledTimes(1));
      expect(mockSharePdf.mock.calls[0]?.[0]).toBe('receipt-RK-PAY-0009.pdf');
    });
  });
});
