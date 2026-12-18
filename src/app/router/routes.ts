import type { RouteRecordRaw } from 'vue-router';

import { catalogRoutes } from '@/features/catalog';
import { checkoutRoutes } from '@/features/checkout';
import { paymentRoutes } from '@/features/payments';

export const routes: RouteRecordRaw[] = [
  ...catalogRoutes,
  ...checkoutRoutes,
  ...paymentRoutes,
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'catalog' },
  },
];
