import type { Module } from 'vuex';

export interface SessionState {
  ready: boolean;
}

export const sessionStore: Module<SessionState, object> = {
  namespaced: true,
  state: () => ({ ready: false }),
};
