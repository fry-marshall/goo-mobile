import { ApiError } from '@/api/fetcher';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';

describe('4. Rent a car — request', () => {
  describe('says "Ces jours sont déjà demandés" on 409 ALREADY_REQUESTED', () => {
    it('matches the code, never the server text', () => {
      const error = new ApiError(
        409,
        'These days are already requested or rented',
        'ALREADY_REQUESTED',
      );

      expect(getErrorMessage(error, RENTAL_ERROR_MESSAGES)).toMatch(
        /^Ces jours sont déjà demandés/,
      );
    });
  });
});
