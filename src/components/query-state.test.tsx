import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';
import { delay, http, HttpResponse } from 'msw';

import { ApiError } from '@/api/fetcher';
import { useUsersGetMe } from '@/api/generated/users/users';
import { QueryState, type QueryStateProps } from '@/components/query-state';
import { COMMON_ERROR_MESSAGES } from '@/features/errors/messages';
import { api, ok } from '@/test/envelope';
import { makeUser } from '@/test/factories/user';
import { usersErrors } from '@/test/handlers/users';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { Text } from '@/components/text';

type Cars = string[];
type Query = QueryStateProps<Cars>['query'];

function query(overrides: Partial<Query> = {}): Query {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    ...overrides,
  };
}

function CarList({ query: state }: { query: Query }) {
  return (
    <QueryState
      query={state}
      skeleton="card"
      isEmpty={(cars) => cars.length === 0}
      empty={<Text>Aucune voiture</Text>}
    >
      {(cars) => cars.map((car) => <Text key={car}>{car}</Text>)}
    </QueryState>
  );
}

function Me() {
  const me = useUsersGetMe();
  return (
    <QueryState query={me} skeleton="header">
      {(user) => <Text>Bonjour {user.first_name}</Text>}
    </QueryState>
  );
}

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('Common rules — QueryState', () => {
  describe('shows grey shapes instead of the cards while loading, never a blank screen', () => {
    it('shows the loading shapes and no card', async () => {
      await renderWithProviders(<CarList query={query({ isLoading: true })} />);

      expect(screen.getByLabelText('Chargement')).toBeOnTheScreen();
      expect(screen.queryByText('Aucune voiture')).not.toBeOnTheScreen();
    });

    it('replaces the shapes with the content once loaded from the API', async () => {
      server.use(
        http.get(api('/users/me'), async () => {
          await delay(100);
          return ok(makeUser());
        }),
      );
      await renderWithProviders(<Me />);

      expect(screen.getByLabelText('Chargement')).toBeOnTheScreen();
      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Chargement')).not.toBeOnTheScreen();
    });

    it('shows the cards once loaded', async () => {
      await renderWithProviders(
        <CarList query={query({ data: ['Toyota Corolla', 'Kia Picanto'] })} />,
      );

      expect(screen.getByText('Toyota Corolla')).toBeOnTheScreen();
      expect(screen.getByText('Kia Picanto')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Chargement')).not.toBeOnTheScreen();
    });

    it('shows the empty state when the list is empty', async () => {
      await renderWithProviders(<CarList query={query({ data: [] })} />);

      expect(screen.getByText('Aucune voiture')).toBeOnTheScreen();
    });
  });

  describe('shows a message and "Réessayer" on error', () => {
    it('shows a simple message, never the server text, and "Réessayer"', async () => {
      const error = new ApiError(500, 'Internal server error', 'INTERNAL_ERROR');
      await renderWithProviders(<CarList query={query({ isError: true, error })} />);

      expect(screen.getByText(COMMON_ERROR_MESSAGES.UNKNOWN_ERROR ?? '')).toBeOnTheScreen();
      expect(screen.queryByText('Internal server error')).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
    });

    it('loads again when "Réessayer" is pressed', async () => {
      const user = userEvent.setup();
      const refetch = jest.fn();
      const error = new ApiError(0, '', 'NETWORK_ERROR');
      await renderWithProviders(<CarList query={query({ isError: true, error, refetch })} />);

      await user.press(screen.getByRole('button', { name: 'Réessayer' }));

      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('shows the error of a failed API call, then the content after "Réessayer"', async () => {
      const user = userEvent.setup();
      server.use(usersErrors.getMe.notFound);
      await renderWithProviders(<Me />);

      expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
      expect(screen.queryByText('User not found')).not.toBeOnTheScreen();

      server.resetHandlers();
      await user.press(screen.getByRole('button', { name: 'Réessayer' }));

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
    });
  });

  describe('keeps the displayed data when a refetch fails', () => {
    it('keeps the cards when a background refresh fails', async () => {
      const error = new ApiError(0, '', 'NETWORK_ERROR');
      await renderWithProviders(
        <CarList query={query({ data: ['Toyota Corolla'], isError: true, error })} />,
      );

      expect(screen.getByText('Toyota Corolla')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Chargement')).not.toBeOnTheScreen();
    });

    it('keeps the content loaded from the API when the refresh fails', async () => {
      const { queryClient } = await renderWithProviders(<Me />);
      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();

      server.use(http.get(api('/users/me'), () => HttpResponse.error()));
      await act(() => queryClient.refetchQueries());

      expect(screen.getByText('Bonjour Awa')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Chargement')).not.toBeOnTheScreen();
    });
  });
});
