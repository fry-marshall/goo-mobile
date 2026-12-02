import { ofName } from '@/lib/of-name';

describe('ofName', () => {
  it('says "de Koffi"', () => expect(ofName('Koffi')).toBe('de Koffi'));
  it('says "d\'Awa" and "d\'Élodie"', () => {
    expect(ofName('Awa')).toBe("d'Awa");
    expect(ofName('Élodie')).toBe("d'Élodie");
  });
});
