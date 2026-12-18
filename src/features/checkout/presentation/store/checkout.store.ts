import type { Module } from 'vuex';

export interface CheckoutState {
  ready: boolean;
}

export const checkoutStore: Module<CheckoutState, object> = {
  namespaced: true,
  state: () => ({ ready: false }),
};
