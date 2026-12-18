import { describe, expect, it } from '@jest/globals';

import {
  cardBrand,
  cardBrandHint,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isCardComplete,
  isExpiryValid,
  luhnValid,
} from './card';

const now = new Date(2026, 11, 17);
const draft = {
  number: '4242 4242 4242 4242',
  expiry: '12/29',
  cvv: '123',
  holder: 'Ada Lovelace',
};

describe('tarjeta', () => {
  it('valida el dígito de control', () => {
    expect(luhnValid('4242424242424242')).toBe(true);
    expect(luhnValid('4242424242424241')).toBe(false);
    expect(luhnValid('4242')).toBe(false);
  });

  it('reconoce Visa y Mastercard, incluida la serie 2, desde el prefijo y al validar', () => {
    expect(cardBrandHint('4')).toBe('visa');
    expect(cardBrandHint('52')).toBe('mastercard');
    expect(cardBrandHint('2223')).toBe('mastercard');
    expect(cardBrandHint('37')).toBeNull();
    expect(cardBrand('4242 4242 4242 4242')).toBe('visa');
    expect(cardBrand('5555555555554444')).toBe('mastercard');
    expect(cardBrand('2223003122003222')).toBe('mastercard');
    expect(cardBrand('378282246310005')).toBeNull();
    expect(cardBrand('6011111111111117')).toBeNull();
  });

  it('agrupa el número de a cuatro y deja solo dígitos', () => {
    expect(formatCardNumber('4242-4242 42424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('')).toBe('');
    expect(digitsOnly('12/29')).toBe('1229');
  });

  it('arma el vencimiento como MM/AA mientras se escribe', () => {
    expect(formatExpiry('1')).toBe('1');
    expect(formatExpiry('122')).toBe('12/2');
    expect(formatExpiry('12/299')).toBe('12/29');
  });

  it('acepta el vencimiento hasta el final de su mes', () => {
    expect(isExpiryValid('12/26', now)).toBe(true);
    expect(isExpiryValid('11/26', now)).toBe(false);
    expect(isExpiryValid('13/30', now)).toBe(false);
    expect(isExpiryValid('00/30', now)).toBe(false);
    expect(isExpiryValid('1/30', now)).toBe(false);
  });

  it('exige todos los datos para tokenizar', () => {
    expect(isCardComplete(draft, now)).toBe(true);
    expect(isCardComplete({ ...draft, number: '4242424242424241' }, now)).toBe(false);
    expect(isCardComplete({ ...draft, expiry: '01/20' }, now)).toBe(false);
    expect(isCardComplete({ ...draft, cvv: '12' }, now)).toBe(false);
    expect(isCardComplete({ ...draft, holder: '  ' }, now)).toBe(false);
  });
});
