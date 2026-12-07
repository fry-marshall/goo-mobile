import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

// GoO's WhatsApp, +225 07 15 36 70 84 (Shallmar, 7/12). EXPO_PUBLIC_GOO_WHATSAPP may override it.
export const GOO_WHATSAPP = '2250715367084';

function gooWhatsAppNumber(): string {
  return (process.env.EXPO_PUBLIC_GOO_WHATSAPP ?? '').replace(/\D/g, '') || GOO_WHATSAPP;
}

function digits(e164: string): string {
  return e164.replace(/\D/g, '');
}

async function openWhatsAppTo(number: string, message?: string): Promise<void> {
  const text = message ? `&text=${encodeURIComponent(message)}` : '';
  const app = `whatsapp://send?phone=${number}${text}`;
  if (await Linking.canOpenURL(app).catch(() => false)) {
    await Linking.openURL(app);
    return;
  }
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  await Linking.openURL(`https://wa.me/${number}${query}`);
}

/** Opens WhatsApp to GoO, or the browser (wa.me) when WhatsApp is not installed. */
export function openGooWhatsApp(message?: string): Promise<void> {
  return openWhatsAppTo(gooWhatsAppNumber(), message);
}

export function openWhatsApp(e164: string): Promise<void> {
  return openWhatsAppTo(digits(e164));
}

export function callPhone(e164: string): Promise<void> {
  return Linking.openURL(`tel:${e164}`);
}

/** GoO's rules and privacy, on the public site (Shallmar, 2/12): no page inside the app. */
export const TERMS_URL = 'https://goo.rentals/terms-and-conditions';

export function openTerms(): void {
  void WebBrowser.openBrowserAsync(TERMS_URL);
}
