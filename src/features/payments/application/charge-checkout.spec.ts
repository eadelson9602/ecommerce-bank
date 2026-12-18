import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { fakePaymentGateway, paymentView } from '@test/fake-payment-gateway';

import { chargeCheckout } from './charge-checkout';

const tokens = { cardToken: 'tok_test_1', acceptanceToken: 'acc_1' };

describe('chargeCheckout', () => {
  it('cobra con el token y la clave de idempotencia', async () => {
    const { gateway, calls } = fakePaymentGateway();

    await expect(chargeCheckout(gateway, tokens, 'key-12345')).resolves.toEqual(
      Result.ok(paymentView()),
    );
    expect(calls).toEqual(['charge tok_test_1 key-12345']);
  });

  it('nunca manda al API algo con forma de número de tarjeta', async () => {
    const { gateway, calls } = fakePaymentGateway();

    for (const bad of [
      { ...tokens, cardToken: '4242424242424242' },
      { ...tokens, cardToken: '' },
      { ...tokens, acceptanceToken: '' },
    ]) {
      await expect(chargeCheckout(gateway, bad, 'key-12345')).resolves.toEqual(
        Result.fail('PAYMENT_ERROR'),
      );
    }
    expect(calls).toEqual([]);
  });
});
