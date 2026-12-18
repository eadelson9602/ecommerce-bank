import { afterEach, describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { installFakeFetch } from '@test/fake-fetch';

import { createAppStore, useAppStore } from './index';

let restore = () => {};

afterEach(() => restore());

describe('createAppStore', () => {
  it('registra un módulo por feature con su estado inicial', () => {
    const store = createAppStore();

    expect(Object.keys(store.state).sort()).toEqual(['catalog', 'checkout', 'session']);
    expect(store.state.catalog).toEqual({ products: [], loadedAt: null, status: 'idle' });
  });

  it('conecta el catálogo al API configurado', async () => {
    const fake = installFakeFetch({ '/api/products': { status: 200, body: [] } });
    restore = fake.restore;

    await createAppStore({ apiBase: 'http://api.test', strict: true }).dispatch('catalog/load');

    expect(fake.calls[0]?.url).toBe('http://api.test/api/products');
  });

  it('entrega el store instalado en la app', () => {
    const store = createAppStore();
    const app = createApp({ render: () => null }).use(store);

    expect(app.runWithContext(() => useAppStore())).toBe(store);
  });
});
