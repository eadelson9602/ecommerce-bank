import { describe, expect, it } from '@jest/globals';
import { createMemoryHistory, createRouter } from 'vue-router';

import { orderProps, paymentRoutes } from './routes';

function router() {
  return createRouter({ history: createMemoryHistory(), routes: paymentRoutes });
}

describe('rutas del pago', () => {
  it('lleva la referencia y el token del enlace como props', async () => {
    const r = router();

    await r.push('/orders/ref-1?token=tok-1');

    expect(r.currentRoute.value.name).toBe('order');
    expect(orderProps(r.currentRoute.value)).toEqual({ reference: 'ref-1', token: 'tok-1' });
  });

  it('ignora un token ausente o repetido', async () => {
    const r = router();

    await r.push('/orders/ref-1');
    expect(orderProps(r.currentRoute.value).token).toBeNull();

    await r.push('/orders/ref-1?token=a&token=b');
    expect(orderProps(r.currentRoute.value).token).toBeNull();
  });
});
