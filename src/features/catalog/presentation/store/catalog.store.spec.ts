import { describe, expect, it } from '@jest/globals';
import { createStore } from 'vuex';

import { Result } from '@/shared/domain/result';

import type { CatalogRepository } from '../../domain/catalog.repository';
import type { CatalogProduct } from '../../domain/product';
import { createCatalogStore, type CatalogState } from './catalog.store';

const cafe: CatalogProduct = {
  id: 'cafe',
  name: 'Café',
  description: '',
  priceInCents: 100,
  availableUnits: 2,
  image: { src: '', webpSrcSet: '', avifSrcSet: '', width: 1, height: 1 },
};

function setup(repository: Partial<CatalogRepository> = {}) {
  let now = 1_000;
  const calls = { list: 0, find: 0 };
  const repo: CatalogRepository = {
    list: () => {
      calls.list += 1;
      return Promise.resolve(Result.ok([cafe]));
    },
    find: () => {
      calls.find += 1;
      return Promise.resolve(Result.ok(null));
    },
    ...repository,
  };
  const store = createStore<{ catalog: CatalogState }>({
    modules: { catalog: createCatalogStore(repo, () => now) },
  });
  return { store, calls, advance: (ms: number) => (now += ms) };
}

describe('catalog store', () => {
  it('carga el catálogo y lo reutiliza mientras está fresco', async () => {
    const { store, calls, advance } = setup();

    await expect(store.dispatch('catalog/load')).resolves.toEqual([cafe]);
    advance(10_000);
    await store.dispatch('catalog/load');

    expect(store.state.catalog).toEqual({ products: [cafe], loadedAt: 1_000, status: 'ready' });
    expect(calls.list).toBe(1);
  });

  it('vuelve a pedirlo cuando vence o se invalida', async () => {
    const { store, calls, advance } = setup();

    await store.dispatch('catalog/load');
    advance(31_000);
    await store.dispatch('catalog/load');
    store.commit('catalog/invalidate');
    expect(store.state.catalog.status).toBe('idle');
    await store.dispatch('catalog/load');

    expect(calls.list).toBe(3);
    expect(store.state.catalog.loadedAt).toBe(32_000);
  });

  it('marca el error y devuelve una lista vacía', async () => {
    const { store } = setup({ list: () => Promise.resolve(Result.fail('UNAVAILABLE')) });

    await expect(store.dispatch('catalog/load')).resolves.toEqual([]);
    expect(store.state.catalog.status).toBe('error');
  });

  it('resuelve la ficha desde el listado o la marca como inexistente', async () => {
    const { store, calls } = setup();

    await expect(store.dispatch('catalog/product', 'cafe')).resolves.toEqual({
      status: 'ready',
      product: cafe,
    });
    await expect(store.dispatch('catalog/product', 'otro')).resolves.toEqual({
      status: 'missing',
    });
    expect(calls.find).toBe(1);
  });

  it('pide al API el producto que no vino en el listado', async () => {
    const taza = { ...cafe, id: 'taza' };
    const { store } = setup({ find: () => Promise.resolve(Result.ok(taza)) });

    await expect(store.dispatch('catalog/product', 'taza')).resolves.toEqual({
      status: 'ready',
      product: taza,
    });
  });

  it('responde error si el catálogo o la ficha no cargan', async () => {
    const listDown = setup({ list: () => Promise.resolve(Result.fail('UNAVAILABLE')) });
    const findDown = setup({ find: () => Promise.resolve(Result.fail('UNAVAILABLE')) });

    await expect(listDown.store.dispatch('catalog/product', 'cafe')).resolves.toEqual({
      status: 'error',
    });
    expect(listDown.calls.find).toBe(0);
    await expect(findDown.store.dispatch('catalog/product', 'otro')).resolves.toEqual({
      status: 'error',
    });
  });
});
