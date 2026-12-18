import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router';

export function orderProps(route: RouteLocationNormalized) {
  const { token } = route.query;
  return {
    reference: String(route.params.reference),
    token: typeof token === 'string' ? token : null,
  };
}

export const paymentRoutes: RouteRecordRaw[] = [
  {
    path: '/orders/:reference',
    name: 'order',
    component: () => import('./pages/OrderPage.vue'),
    props: orderProps,
  },
];
