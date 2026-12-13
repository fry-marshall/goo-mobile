import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { isStagingApi, StagingBadge } from '@/components/staging-badge';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderBadge() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <StagingBadge />
    </SafeAreaProvider>,
  );
}

describe('StagingBadge', () => {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = apiUrl;
  });

  it.each([
    ['https://goo-api.mfry.io', true],
    ['https://goo-api.mfry.io/', true],
    ['https://api.goo.rentals', false],
    ['https://notmfry.io', false],
    ['', false],
    [undefined, false],
    ['not a url', false],
  ])('knows whether %s is the staging API', (url, expected) => {
    expect(isStagingApi(url)).toBe(expected);
  });

  it('shows « STAGING » when the app talks to the staging API (Android and iOS)', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://goo-api.mfry.io';
    await renderBadge();

    expect(screen.getByText('STAGING')).toBeOnTheScreen();
  });

  it('shows nothing in production', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.goo.rentals';
    await renderBadge();

    expect(screen.queryByText('STAGING')).not.toBeOnTheScreen();
  });
});
