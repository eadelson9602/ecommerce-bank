import { afterEach, describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { installFakeFetch } from '@test/fake-fetch';
import { paymentView } from '@test/fake-payment-gateway';

import { createHttpPaymentGateway, payFailure } from './http-payment.gateway';

let restore = () => {};

afterEach(() => restore());

describe('createHttpPaymentGateway', () => {
  it('cobra con la clave de idempotencia y solo los tokens', async () => {
    const fake = installFakeFetch({
      'POST /api/checkout-sessions/current/payments': { status: 200, body: paymentView() },
    });
    restore = fake.restore;

    const result = await createHttpPaymentGateway('http://api.test').charge(
      { cardToken: 'tok_1', acceptanceToken: 'acc_1' },
      'key-12345',
    );

    expect(result).toEqual(Result.ok(paymentView()));
    const init = fake.calls[0].init;
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe('key-12345');
    expect(init.body).toBe('{"cardToken":"tok_1","acceptanceToken":"acc_1"}');
    expect(init.credentials).toBe('include');
  });

  it('consulta el estado del cobro por su referencia', async () => {
    const fake = installFakeFetch({
      '/api/transactions/ref%2F1': { status: 200, body: paymentView({ status: 'APPROVED' }) },
    });
    restore = fake.restore;

    await expect(createHttpPaymentGateway('').status('ref/1')).resolves.toEqual(
      Result.ok(paymentView({ status: 'APPROVED' })),
    );
  });

  it('traduce el estado HTTP del rechazo', async () => {
    restore = installFakeFetch({
      'POST /api/checkout-sessions/current/payments': { status: 409, body: {} },
    }).restore;

    await expect(
      createHttpPaymentGateway('').charge({ cardToken: 't', acceptanceToken: 'a' }, 'k'),
    ).resolves.toEqual(Result.fail('OUT_OF_STOCK'));
  });
});

describe('payFailure', () => {
  it('distingue stock, pasarela sin configurar y el resto', () => {
    expect([409, 503, 502, 400, undefined].map(payFailure)).toEqual([
      'OUT_OF_STOCK',
      'GATEWAY_NOT_CONFIGURED',
      'PAYMENT_ERROR',
      'PAYMENT_ERROR',
      'PAYMENT_ERROR',
    ]);
  });
});
