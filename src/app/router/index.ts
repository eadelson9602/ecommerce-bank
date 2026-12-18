import { createRouter, createWebHistory, type RouterHistory } from 'vue-router';

import { routes } from './routes';

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes,
    scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  });
}
