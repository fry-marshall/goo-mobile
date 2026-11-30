import { countByPill, rentalPill } from '@/features/rentals/rental-filters';
import { makeApprovedRenterRental } from '@/test/factories/rental';

describe('5. My rentals and my payments — rental pills', () => {
  it.todo('puts each rental in one pill from its API status');

  // Criterion of MOB-7 (section 4): the deadline is the API's payment_deadline_at.
  describe('drops a rental from "À payer" once payment_deadline_at is past (4 h, D-023)', () => {
    const rental = makeApprovedRenterRental({ payment_deadline_at: '2026-11-26T13:00:00.000Z' });

    it('keeps an approved rental in "À payer" before payment_deadline_at', () => {
      expect(rentalPill(rental, 'renter', new Date('2026-11-26T12:59:00.000Z'))).toBe('toPay');
    });

    it('takes it out of "À payer" once payment_deadline_at is past', () => {
      expect(rentalPill(rental, 'renter', new Date('2026-11-26T13:01:00.000Z'))).not.toBe('toPay');
    });

    it('does not count it in "À payer" once payment_deadline_at is past', () => {
      const late = makeApprovedRenterRental({
        id: 'rental-late',
        payment_deadline_at: '2026-11-26T10:00:00.000Z',
      });

      expect(
        countByPill([rental, late], 'renter', new Date('2026-11-26T12:00:00.000Z')).toPay,
      ).toBe(1);
    });
  });
});
