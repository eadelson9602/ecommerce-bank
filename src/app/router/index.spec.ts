import { describe, expect, it } from '@jest/globals';
import { createMemoryHistory } from 'vue-router';

import { createAppRouter } from './index';
import { routes } from './routes';

describe('createAppRouter', () => {
  it('abre el catálogo en la raíz y la ficha con el id como prop', async () => {
    const router = createAppRouter(createMemoryHistory());

    await router.push('/');
    expect(router.currentRoute.value.name).toBe('catalog');

    await router.push('/products/p-1');
    expect(router.currentRoute.value.name).toBe('product');
    expect(router.currentRoute.value.params).toEqual({ id: 'p-1' });
  });

  it('redirige una ruta desconocida al catálogo', async () => {
    const router = createAppRouter(createMemoryHistory());

    await router.push('/no-existe');

    expect(router.currentRoute.value.fullPath).toBe('/');
  });

  it('conserva el scroll guardado, baja al ancla o sube al inicio', () => {
    const router = createAppRouter(createMemoryHistory());
    const scroll = router.options.scrollBehavior;
    const route = router.currentRoute.value;
    const anchored = { ...route, hash: '#collection' };

    expect(scroll?.(route, route, { left: 0, top: 120 })).toEqual({ left: 0, top: 120 });
    expect(scroll?.(anchored, route, null)).toEqual({ el: '#collection' });
    expect(scroll?.(route, route, null)).toEqual({ top: 0 });
  });

  it('carga cada página de forma diferida', async () => {
    const loaders = routes.flatMap((route) =>
      typeof route.component === 'function' ? [route.component as () => Promise<unknown>] : [],
    );

    expect(loaders.length).toBeGreaterThan(0);
    await Promise.all(loaders.map((load) => expect(load()).resolves.toBeDefined()));
  });
});
