import { EASY_PINS, isEasyPin } from '@/features/auth/pin-rules';

describe('3. Sign in, create an account — PIN rules', () => {
  describe('refuses repeated digits, 1234, 4321, 0123, 9876, 1212 and 2580', () => {
    it.each([...EASY_PINS])('refuses %s', (pin) => {
      expect(isEasyPin(pin)).toBe(true);
    });

    it.each(['4825', '1357', '0707', '9182'])('accepts %s', (pin) => {
      expect(isEasyPin(pin)).toBe(false);
    });
  });
});
