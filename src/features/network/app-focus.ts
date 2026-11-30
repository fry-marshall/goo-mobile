import { focusManager } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

// React Native has no window focus event: the app coming back to the foreground refetches the
// screen's queries, so a rental changed on another phone shows without relaunching the app.
export function setupAppFocus(): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const subscription = AppState.addEventListener('change', (status: AppStateStatus) =>
    focusManager.setFocused(status === 'active'),
  );
  return () => subscription.remove();
}
