import { createRouter, createWebHistory, type RouterHistory } from 'vue-router';

import { routes } from './routes';

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes,
    scrollBehavior: (to, _from, saved) => {
      if (saved) return saved;
      if (to.hash) return { el: to.hash };
      return { top: 0 };
    },
  });
}
