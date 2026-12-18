import { computed } from 'vue';
import { useStore } from 'vuex';

import type { CatalogProduct } from '../../domain/product';
import type { CatalogState, ProductView } from '../store/catalog.store';

export function useCatalog() {
  const store = useStore<{ catalog: CatalogState }>();
  return {
    products: computed(() => store.state.catalog.products),
    status: computed(() => store.state.catalog.status),
    load: () => store.dispatch('catalog/load') as Promise<CatalogProduct[]>,
    product: (id: string) => store.dispatch('catalog/product', id) as Promise<ProductView>,
    invalidate: () => store.commit('catalog/invalidate'),
  };
}
