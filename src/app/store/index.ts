import { createStore, useStore, type Store } from 'vuex';

import {
  createCatalogStore,
  createHttpCatalogRepository,
  type CatalogState,
} from '@/features/catalog';
import {
  createCheckoutStore,
  createHttpCartGateway,
  type CheckoutState,
} from '@/features/checkout';
import { sessionStore, type SessionState } from '@/features/session';

export interface RootState {
  catalog: CatalogState;
  checkout: CheckoutState;
  session: SessionState;
}

export interface AppStoreOptions {
  apiBase?: string;
  strict?: boolean;
}

// Raíz de composición: aquí se eligen los adaptadores que recibe cada feature.
export function createAppStore({ apiBase = '', strict = false }: AppStoreOptions = {}) {
  return createStore<RootState>({
    strict,
    modules: {
      catalog: createCatalogStore(createHttpCatalogRepository(apiBase)),
      checkout: createCheckoutStore(createHttpCartGateway(apiBase)),
      session: sessionStore,
    },
  });
}

export function useAppStore(): Store<RootState> {
  return useStore<RootState>();
}
