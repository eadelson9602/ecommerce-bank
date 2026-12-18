import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { createAppStore, storeKey, useAppStore } from './index';

describe('createAppStore', () => {
  it('registra catalog, checkout y session con su estado inicial', () => {
    const store = createAppStore();

    expect(Object.keys(store.state).sort()).toEqual(['catalog', 'checkout', 'session']);
    expect(store.state.catalog).toEqual({ ready: false });
    expect(store.state.checkout).toEqual({ ready: false });
    expect(store.state.session).toEqual({ ready: false });
  });

  it('crea un estado nuevo por instancia', () => {
    const first = createAppStore();
    const second = createAppStore(true);

    expect(first.state.catalog).not.toBe(second.state.catalog);
  });

  it('entrega el store instalado con su clave', () => {
    const store = createAppStore();
    const app = createApp({ render: () => null }).use(store, storeKey);

    expect(app.runWithContext(() => useAppStore())).toBe(store);
  });
});
