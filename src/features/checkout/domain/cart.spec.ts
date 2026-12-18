import { describe, expect, it } from '@jest/globals';

import { isValidQuantity, lineTotalInCents, unitCount, type CheckoutLine } from './cart';

const line = (quantity: number) => ({ quantity }) as CheckoutLine;

describe('carrito', () => {
  it('acepta de 1 a 10 unidades enteras', () => {
    expect([1, 10].map(isValidQuantity)).toEqual([true, true]);
    expect([0, 11, 2.5, Number.NaN].map(isValidQuantity)).toEqual([false, false, false, false]);
  });

  it('suma las unidades de todas las líneas', () => {
    expect(unitCount(null)).toBe(0);
    expect(unitCount({ lines: [] })).toBe(0);
    expect(unitCount({ lines: [line(2), line(3)] })).toBe(5);
  });

  it('calcula el total de una línea', () => {
    expect(lineTotalInCents({ unitPriceInCents: 1_850_000, quantity: 2 })).toBe(3_700_000);
  });
});
