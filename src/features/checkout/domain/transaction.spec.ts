import { describe, expect, it } from '@jest/globals';

import { fallbackQuoteForTransaction } from './transaction';

describe('fallbackQuoteForTransaction', () => {
  it('arma un resumen mínimo con el total cobrado cuando la sesión ya cerró líneas', () => {
    expect(
      fallbackQuoteForTransaction({
        reference: 'ref-1',
        status: 'APPROVED',
        amountInCents: 3_130_000,
        productId: 'p1',
      }),
    ).toEqual({
      productSubtotalInCents: 0,
      baseFeeInCents: 0,
      shippingInCents: 0,
      totalInCents: 3_130_000,
    });
  });
});
