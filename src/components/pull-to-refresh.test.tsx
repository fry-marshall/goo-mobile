import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { ScrollView } from 'react-native';

import { usePullToRefresh } from './pull-to-refresh';

function List() {
  const refreshControl = usePullToRefresh();
  return <ScrollView testID="list" refreshControl={refreshControl} />;
}

describe('usePullToRefresh', () => {
  it('fetches again the data on screen when the list is pulled down (Shallmar, 5/12)', async () => {
    const client = new QueryClient();
    const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
    await render(
      <QueryClientProvider client={client}>
        <List />
      </QueryClientProvider>,
    );
    const control = screen.getByTestId('list').props.refreshControl;
    await act(async () => {
      await control.props.onRefresh();
    });
    expect(refetch).toHaveBeenCalledWith({ type: 'active' });
  });
});
