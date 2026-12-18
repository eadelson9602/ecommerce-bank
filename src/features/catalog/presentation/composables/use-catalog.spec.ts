import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';
import { createStore } from 'vuex';

import { Result } from '@/shared/domain/result';

import type { CatalogProduct } from '../../domain/product';
import { createCatalogStore } from '../store/catalog.store';
import { useCatalog } from './use-catalog';

const cafe = { id: 'cafe', name: 'Café' } as CatalogProduct;

describe('useCatalog', () => {
  it('expone el estado y las acciones del módulo catalog', async () => {
    const store = createStore({
      modules: {
        catalog: createCatalogStore({
          list: () => Promise.resolve(Result.ok([cafe])),
          find: () => Promise.resolve(Result.ok(null)),
        }),
      },
    });
    const app = createApp({ render: () => null }).use(store);
    const catalog = app.runWithContext(() => useCatalog());

    expect(catalog.status.value).toBe('idle');
    await expect(catalog.load()).resolves.toEqual([cafe]);
    expect(catalog.products.value).toEqual([cafe]);
    await expect(catalog.product('cafe')).resolves.toEqual({ status: 'ready', product: cafe });
    catalog.invalidate();
    expect(catalog.status.value).toBe('idle');
  });
});
