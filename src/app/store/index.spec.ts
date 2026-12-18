import { afterEach, describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { installFakeFetch } from '@test/fake-fetch';

import { createAppStore, useAppStore } from './index';

let restore = () => {};

afterEach(() => restore());

describe('createAppStore', () => {
  it('registra un módulo por feature con su estado inicial', () => {
    const store = createAppStore();

    expect(Object.keys(store.state).sort()).toEqual(['catalog', 'checkout']);
    expect(store.state.catalog).toEqual({ products: [], loadedAt: null, status: 'idle' });
    expect(store.state.checkout).toEqual({
      cart: null,
      quote: null,
      transaction: null,
      status: 'idle',
    });
  });

  it('conecta el catálogo y el carrito al API configurado', async () => {
    const fake = installFakeFetch({
      '/api/products': { status: 200, body: [] },
      '/api/checkout-sessions/current': {
        status: 404,
        body: { message: 'Sesión de checkout no encontrada' },
      },
    });
    restore = fake.restore;
    const store = createAppStore({ apiBase: 'http://api.test', strict: true });

    await store.dispatch('catalog/load');
    await store.dispatch('checkout/load');

    expect(fake.calls.map((call) => call.url)).toEqual([
      'http://api.test/api/products',
      'http://api.test/api/checkout-sessions/current',
    ]);
    expect(store.state.checkout.status).toBe('ready');
  });

  it('entrega el store instalado en la app', () => {
    const store = createAppStore();
    const app = createApp({ render: () => null }).use(store);

    expect(app.runWithContext(() => useAppStore())).toBe(store);
  });
});
