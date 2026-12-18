import type { InjectionKey } from 'vue';
import { createStore, useStore, type Store } from 'vuex';

import { catalogStore, type CatalogState } from '@/features/catalog';
import { checkoutStore, type CheckoutState } from '@/features/checkout';
import { sessionStore, type SessionState } from '@/features/session';

export interface RootState {
  catalog: CatalogState;
  checkout: CheckoutState;
  session: SessionState;
}

export const storeKey: InjectionKey<Store<RootState>> = Symbol('store');

export function createAppStore(strict = false): Store<RootState> {
  return createStore<RootState>({
    strict,
    modules: {
      catalog: catalogStore,
      checkout: checkoutStore,
      session: sessionStore,
    },
  });
}

export function useAppStore(): Store<RootState> {
  return useStore(storeKey);
}
