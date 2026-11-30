import { notImplemented } from '@/lib/not-implemented';

/** Opens WhatsApp to GoO, or the browser (wa.me) when WhatsApp is not installed. */
export function openGooWhatsApp(_message?: string): Promise<void> {
  return notImplemented('openGooWhatsApp');
}

export function openWhatsApp(_e164: string): Promise<void> {
  return notImplemented('openWhatsApp');
}

export function callPhone(_e164: string): Promise<void> {
  return notImplemented('callPhone');
}
