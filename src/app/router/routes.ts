import type { RouteRecordRaw } from 'vue-router';

import { catalogRoutes } from '@/features/catalog';

export const routes: RouteRecordRaw[] = [
  ...catalogRoutes,
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'catalog' },
  },
];
