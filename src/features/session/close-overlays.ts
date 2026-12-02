import { router } from 'expo-router';

/**
 * Closes the windows and sheets open over the app (reminder, « a dit oui », pay sheet) before the
 * session locks or ends. Left open, a transparent window stays frozen over the PIN screen and
 * blocks every tap.
 */
export function closeOverlays(): void {
  try {
    if (router.canDismiss()) router.dismissAll();
  } catch {
    // No navigation yet (start, tests of the store): nothing is open.
  }
}
