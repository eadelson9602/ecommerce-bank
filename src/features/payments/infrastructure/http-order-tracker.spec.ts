import { afterEach, describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { installFakeFetch } from '@test/fake-fetch';

import { createHttpOrderTracker, trackError } from './http-order-tracker';

const order = { reference: 'ref-1', status: 'PENDING', amountInCents: 3_130_000 };
let restore = () => {};

afterEach(() => restore());

describe('createHttpOrderTracker', () => {
  it('consulta la compra con el token del enlace', async () => {
    const fake = installFakeFetch({ '/api/orders/ref-1': { status: 200, body: order } });
    restore = fake.restore;

    const result = await createHttpOrderTracker('http://api.test').track('ref-1', 'a b');

    expect(result).toEqual(Result.ok(order));
    expect(fake.calls[0].url).toBe('http://api.test/api/orders/ref-1?token=a%20b');
  });

  it('sin token consulta con la cookie de la sesión', async () => {
    const fake = installFakeFetch({ '/api/orders/ref-1': { status: 200, body: order } });
    restore = fake.restore;

    await createHttpOrderTracker('').track('ref-1', null);

    expect(fake.calls[0].url).toBe('/api/orders/ref-1');
    expect(fake.calls[0].init.credentials).toBe('include');
  });

  it('distingue un enlace ajeno de una compra que no existe', async () => {
    restore = installFakeFetch({ '/api/orders/ref-1': { status: 401, body: {} } }).restore;

    await expect(createHttpOrderTracker('').track('ref-1', 'x')).resolves.toEqual(
      Result.fail('FORBIDDEN'),
    );
    await expect(createHttpOrderTracker('').track('ref-2', 'x')).resolves.toEqual(
      Result.fail('NOT_FOUND'),
    );
  });
});

describe('trackError', () => {
  it('mapea el estado HTTP', () => {
    expect([401, 403, 404, 500, undefined].map(trackError)).toEqual([
      'FORBIDDEN',
      'FORBIDDEN',
      'NOT_FOUND',
      'UNAVAILABLE',
      'UNAVAILABLE',
    ]);
  });
});
