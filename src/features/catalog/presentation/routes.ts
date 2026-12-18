import type { RouteRecordRaw } from 'vue-router';

export const catalogRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'catalog',
    component: () => import('./pages/CatalogPage.vue'),
  },
  {
    path: '/products/:id',
    name: 'product',
    component: () => import('./pages/ProductPage.vue'),
    props: true,
  },
];
