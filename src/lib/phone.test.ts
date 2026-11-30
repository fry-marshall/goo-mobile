import { formatPhone, isCompleteNumber, toE164 } from '@/lib/phone';

describe('3. Sign in, create an account — phone', () => {
  describe("stores a number as E.164 for Côte d'Ivoire (10 digits) and France (9 digits)", () => {
    it('keeps the 10 digits of an Ivorian number after +225', () => {
      expect(toE164('CI', '0707123456')).toBe('+2250707123456');
    });

    it('puts the 9 digits of a French number after +33', () => {
      expect(toE164('FR', '612345678')).toBe('+33612345678');
    });

    it.each([
      ['CI', '0707123456', true],
      ['CI', '070712345', false],
      ['FR', '612345678', true],
      ['FR', '61234567', false],
      ['FR', '0612345678', false],
    ] as const)('in %s, %s is complete: %s', (country, number, complete) => {
      expect(isCompleteNumber(country, number)).toBe(complete);
    });
  });

  describe('displays a number as "+225 07 07 12 34 56"', () => {
    it('groups an Ivorian number by two digits', () => {
      expect(formatPhone('+2250707123456')).toBe('+225 07 07 12 34 56');
    });

    it('displays a French number as "+33 6 12 34 56 78"', () => {
      expect(formatPhone('+33612345678')).toBe('+33 6 12 34 56 78');
    });
  });
});
