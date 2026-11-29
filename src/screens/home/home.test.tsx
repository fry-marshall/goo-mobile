import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from '@/screens/home';

describe('HomeScreen', () => {
  it('renders the app name', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText('GoO')).toBeOnTheScreen();
  });
});
