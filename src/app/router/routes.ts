import type { RouteRecordRaw } from 'vue-router';

import { catalogRoutes } from '@/features/catalog';
import { checkoutRoutes } from '@/features/checkout';

export const routes: RouteRecordRaw[] = [
  ...catalogRoutes,
  ...checkoutRoutes,
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'catalog' },
  },
];
