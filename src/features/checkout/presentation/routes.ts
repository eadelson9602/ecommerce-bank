import type { RouteRecordRaw } from 'vue-router';

export const checkoutRoutes: RouteRecordRaw[] = [
  {
    path: '/cart',
    name: 'cart',
    component: () => import('./pages/CartPage.vue'),
  },
];
