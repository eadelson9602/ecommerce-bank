import type { Module } from 'vuex';

export interface CatalogState {
  ready: boolean;
}

export const catalogStore: Module<CatalogState, object> = {
  namespaced: true,
  state: () => ({ ready: false }),
};
