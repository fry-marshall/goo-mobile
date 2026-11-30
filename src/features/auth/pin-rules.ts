import { notImplemented } from '@/lib/not-implemented';

export const PIN_LENGTH = 4;

// The API refuses them too (PIN_TOO_SIMPLE); checking here gives the message at once.
export const EASY_PINS: readonly string[] = [
  ...Array.from({ length: 10 }, (_, digit) => String(digit).repeat(PIN_LENGTH)),
  '1234',
  '4321',
  '0123',
  '9876',
  '1212',
  '2580',
];

export function isEasyPin(_pin: string): boolean {
  return notImplemented('isEasyPin');
}
