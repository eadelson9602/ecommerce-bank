import type { ActionContext, Module } from 'vuex';

import { findProduct } from '../../application/find-product';
import { loadCatalog } from '../../application/load-catalog';
import type { CatalogRepository } from '../../domain/catalog.repository';
import type { CatalogProduct } from '../../domain/product';

export interface CatalogState {
  products: CatalogProduct[];
  loadedAt: number | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
}

export type ProductView =
  { status: 'ready'; product: CatalogProduct } | { status: 'missing' } | { status: 'error' };

type Context = ActionContext<CatalogState, object>;

export function createCatalogStore(
  repository: CatalogRepository,
  clock: () => number = Date.now,
): Module<CatalogState, object> {
  async function load({ state, commit }: Context): Promise<CatalogProduct[]> {
    const fresh = state.status === 'ready' ? state : { products: [], loadedAt: null };
    if (state.status !== 'ready') commit('loading');
    const result = await loadCatalog(repository, fresh, clock());
    if (!result.ok) {
      commit('failed');
      return [];
    }
    if (!result.value.fromCache) commit('ready', result.value);
    return result.value.products;
  }

  return {
    namespaced: true,
    state: () => ({ products: [], loadedAt: null, status: 'idle' }),
    mutations: {
      loading(state) {
        state.status = 'loading';
      },
      ready(state, payload: { products: CatalogProduct[]; loadedAt: number }) {
        state.products = payload.products;
        state.loadedAt = payload.loadedAt;
        state.status = 'ready';
      },
      failed(state) {
        state.status = 'error';
      },
      invalidate(state) {
        state.loadedAt = null;
        state.status = 'idle';
      },
    },
    actions: {
      load,
      async product(context, id: string): Promise<ProductView> {
        const products = await load(context);
        if (context.state.status === 'error') return { status: 'error' };
        const result = await findProduct(repository, id, products);
        if (result.ok) return { status: 'ready', product: result.value };
        return result.error === 'MISSING' ? { status: 'missing' } : { status: 'error' };
      },
    },
  };
}
