import { afterEach, describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { installFakeFetch, type FakeReply } from '@test/fake-fetch';

import { createHttpCardTokenizer } from './http-card-tokenizer';

const card = { number: '4242424242424242', expiry: '12/29', cvv: '123', holder: 'Ada' };
const acceptance = {
  status: 200,
  body: {
    acceptanceToken: 'acc_1',
    publicKey: 'pub_test_1',
    tokenizeUrl: 'https://gateway.test/v1/tokens/cards',
  },
};

let restore = () => {};

afterEach(() => restore());

type TokenRoute = Parameters<typeof installFakeFetch>[0][string];

function gateway(tokenReply: TokenRoute, acceptanceReply: FakeReply = acceptance) {
  const fake = installFakeFetch({
    '/api/payments/acceptance': acceptanceReply,
    'POST /v1/tokens/cards': tokenReply,
  });
  restore = fake.restore;
  return { tokenizer: createHttpCardTokenizer('http://api.test'), calls: fake.calls };
}

describe('createHttpCardTokenizer', () => {
  it('pide la aceptación al API y tokeniza la tarjeta directo en la pasarela', async () => {
    const { tokenizer, calls } = gateway({ status: 201, body: { data: { id: 'tok_1' } } });

    await expect(tokenizer.tokenize(card)).resolves.toEqual(
      Result.ok({ cardToken: 'tok_1', acceptanceToken: 'acc_1' }),
    );

    expect(calls.map((call) => call.url)).toEqual([
      'http://api.test/api/payments/acceptance',
      'https://gateway.test/v1/tokens/cards',
    ]);
    const tokenCall = calls[1].init;
    expect(tokenCall.credentials).toBe('omit');
    expect(new Headers(tokenCall.headers).get('Authorization')).toBe('Bearer pub_test_1');
    expect(JSON.parse(tokenCall.body as string)).toEqual({
      number: '4242424242424242',
      exp_month: '12',
      exp_year: '29',
      cvc: '123',
      card_holder: 'Ada',
    });
  });

  it('avisa si la pasarela no está configurada en el API', async () => {
    const { tokenizer, calls } = gateway({ status: 201 }, { status: 503, body: {} });

    await expect(tokenizer.tokenize(card)).resolves.toEqual(Result.fail('GATEWAY_NOT_CONFIGURED'));
    expect(calls).toHaveLength(1);
  });

  it('trata como error de pago cualquier otra falla', async () => {
    const cases: [TokenRoute, FakeReply?][] = [
      [{ status: 201 }, { status: 500, body: {} }],
      [{ status: 422, body: { error: 'invalid' } }],
      [{ status: 201, body: { data: {} } }],
      [{ status: 201, body: 'texto' }],
      [{ status: 201, body: { data: 'x' } }],
      [
        () => {
          throw new TypeError('red');
        },
      ],
    ];

    for (const [tokenReply, acceptanceReply] of cases) {
      restore();
      const { tokenizer } = gateway(tokenReply, acceptanceReply);
      await expect(tokenizer.tokenize(card)).resolves.toEqual(Result.fail('PAYMENT_ERROR'));
    }
  });
});
