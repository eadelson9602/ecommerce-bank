import { describe, expect, it } from '@jest/globals';
import { createMemoryHistory } from 'vue-router';

import { createAppRouter } from './index';
import { routes } from './routes';

describe('createAppRouter', () => {
  it('abre el inicio en la raíz', async () => {
    const router = createAppRouter(createMemoryHistory());

    await router.push('/');

    expect(router.currentRoute.value.name).toBe('home');
  });

  it('redirige una ruta desconocida al inicio', async () => {
    const router = createAppRouter(createMemoryHistory());

    await router.push('/no-existe');

    expect(router.currentRoute.value.fullPath).toBe('/');
  });

  it('conserva el scroll guardado y si no, sube al inicio', () => {
    const router = createAppRouter(createMemoryHistory());
    const scroll = router.options.scrollBehavior;
    const route = router.currentRoute.value;

    expect(scroll?.(route, route, { left: 0, top: 120 })).toEqual({ left: 0, top: 120 });
    expect(scroll?.(route, route, null)).toEqual({ top: 0 });
  });

  it('carga las páginas de forma diferida', async () => {
    const loaders = routes.flatMap((route) =>
      typeof route.component === 'function' ? [route.component] : [],
    );

    expect(loaders).toHaveLength(1);
    await expect((loaders[0] as () => Promise<unknown>)()).resolves.toBeDefined();
  });
});
