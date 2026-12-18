import { afterEach, describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { installFakeFetch } from '@test/fake-fetch';

import { cartError, createHttpCartGateway } from './http-cart.gateway';

const noSession = { status: 404, body: { message: 'Sesión de checkout no encontrada' } };
const cart = { id: 's1', lines: [], productSubtotalInCents: 0 };

let restore = () => {};

afterEach(() => restore());

describe('createHttpCartGateway', () => {
  it('lee el carrito actual y devuelve null si no hay sesión', async () => {
    restore = installFakeFetch({ '/api/checkout-sessions/current': noSession }).restore;
    await expect(createHttpCartGateway('').current()).resolves.toEqual(Result.ok(null));
    restore();

    restore = installFakeFetch({
      '/api/checkout-sessions/current': { status: 200, body: cart },
    }).restore;
    await expect(createHttpCartGateway('').current()).resolves.toEqual(Result.ok(cart));
  });

  it('consulta el último cobro de la sesión y maneja ausencia o error', async () => {
    restore = installFakeFetch({ '/api/checkout-sessions/current/payment': noSession }).restore;
    await expect(createHttpCartGateway('').latestPayment()).resolves.toEqual(Result.ok(null));
    restore();

    const payment = {
      reference: 'ref-1',
      status: 'PENDING' as const,
      amountInCents: 2_840_000,
      productId: 'p1',
    };
    restore = installFakeFetch({
      '/api/checkout-sessions/current/payment': { status: 200, body: { payment } },
    }).restore;
    await expect(createHttpCartGateway('').latestPayment()).resolves.toEqual(Result.ok(payment));
    restore();

    restore = installFakeFetch({
      '/api/checkout-sessions/current/payment': { status: 500, body: {} },
    }).restore;
    await expect(createHttpCartGateway('').latestPayment()).resolves.toEqual(
      Result.fail('UNAVAILABLE'),
    );
  });

  it('propaga la caída del API al leer el carrito', async () => {
    restore = installFakeFetch({
      '/api/checkout-sessions/current': { status: 500, body: {} },
    }).restore;

    await expect(createHttpCartGateway('').current()).resolves.toEqual(Result.fail('UNAVAILABLE'));
  });
});

describe('createHttpCartGateway mutaciones y entregas', () => {
  it('abre la sesión y cambia líneas con el método y el cuerpo esperados', async () => {
    const fake = installFakeFetch({
      'POST /api/checkout-sessions': { status: 201, body: cart },
      'POST /api/checkout-sessions/current/lines': { status: 201, body: cart },
      'PATCH /api/checkout-sessions/current/lines/p1': { status: 200, body: cart },
      'DELETE /api/checkout-sessions/current/lines/p1': { status: 200, body: cart },
      'PUT /api/checkout-sessions/current/contact': { status: 200, body: cart },
    });
    restore = fake.restore;
    const gateway = createHttpCartGateway('http://api.test');
    const contact = {
      email: 'ada@example.com',
      addressLine: 'Calle 1',
      city: 'Cali',
      region: 'Valle',
    };

    await gateway.open();
    await gateway.addLine('p1', 2);
    await gateway.changeLine('p1', 3);
    await gateway.removeLine('p1');
    await gateway.saveContact(contact);

    expect(fake.calls.map((call) => `${call.init.method} ${call.url}`)).toEqual([
      'POST http://api.test/api/checkout-sessions',
      'POST http://api.test/api/checkout-sessions/current/lines',
      'PATCH http://api.test/api/checkout-sessions/current/lines/p1',
      'DELETE http://api.test/api/checkout-sessions/current/lines/p1',
      'PUT http://api.test/api/checkout-sessions/current/contact',
    ]);
    expect(fake.calls[1]?.init.body).toBe('{"productId":"p1","quantity":2}');
    expect(fake.calls[2]?.init.body).toBe('{"quantity":3}');
    expect(fake.calls[4]?.init.body).toBe(JSON.stringify(contact));
    expect(fake.calls.every((call) => call.init.credentials === 'include')).toBe(true);
  });

  it('guarda la entrega y devuelve la cotización', async () => {
    const quote = {
      productSubtotalInCents: 1_850_000,
      baseFeeInCents: 0,
      shippingInCents: 990_000,
      totalInCents: 2_840_000,
    };
    const fake = installFakeFetch({
      'PUT /api/checkout-sessions/current/delivery': { status: 200, body: quote },
    });
    restore = fake.restore;
    const request = {
      shippingMethod: 'URBAN' as const,
      addressLine: 'Calle 1',
      city: 'Cali',
      region: 'Valle',
    };

    await expect(createHttpCartGateway('').saveDelivery(request)).resolves.toEqual(
      Result.ok(quote),
    );
    expect(fake.calls[0]?.init.body).toBe(JSON.stringify(request));
  });

  it('distingue la sesión vencida de un rechazo', async () => {
    restore = installFakeFetch({
      'POST /api/checkout-sessions/current/lines': noSession,
      'PATCH /api/checkout-sessions/current/lines/p1': {
        status: 404,
        body: { message: 'Producto no encontrado' },
      },
    }).restore;
    const gateway = createHttpCartGateway('');

    await expect(gateway.addLine('p1', 1)).resolves.toEqual(Result.fail('NO_SESSION'));
    await expect(gateway.changeLine('p1', 1)).resolves.toEqual(Result.fail('REJECTED'));
  });
});

describe('cartError', () => {
  it('clasifica cada falla', () => {
    expect(
      cartError({ status: 404, payload: { message: 'Sesión de checkout no encontrada' } }),
    ).toBe('NO_SESSION');
    expect(cartError({ status: 404 })).toBe('REJECTED');
    expect(cartError({ status: 400, payload: 'texto' })).toBe('REJECTED');
    expect(cartError({ status: 502 })).toBe('UNAVAILABLE');
    expect(cartError(new TypeError('red'))).toBe('UNAVAILABLE');
  });
});
