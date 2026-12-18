/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { flushPromises } from '@vue/test-utils';

import { Result } from '@/shared/domain/result';
import { cart, fakeCartGateway } from '@test/fake-cart-gateway';
import { createMountEnv, sampleProduct } from '@test/mount-helper';

import ProductPhoto from './components/ProductPhoto.vue';
import CatalogPage from './pages/CatalogPage.vue';
import ProductPage from './pages/ProductPage.vue';

describe('ProductPhoto y CatalogPage', () => {
  it('renderiza formatos AVIF y WebP y ajusta prioridad de carga', async () => {
    const env = await createMountEnv();
    const product = sampleProduct();
    const eager = env.render(ProductPhoto, {
      props: { image: product.image, alt: product.name, priority: true },
    });
    const lazy = env.render(ProductPhoto, {
      props: { image: product.image, alt: product.name, priority: false },
    });

    expect(eager.find('source[type="image/avif"]').attributes('srcset')).toContain('cafe.avif');
    expect(eager.find('img').attributes('loading')).toBe('eager');
    expect(lazy.find('img').attributes('loading')).toBe('lazy');
  });

  it('muestra productos en el catálogo, permite filtrar y maneja catálogo vacío o caído', async () => {
    const products = [
      sampleProduct(),
      sampleProduct({ id: 'p2', name: 'Taza Cerámica', availableUnits: 0 }),
    ];
    const env = await createMountEnv({ products });
    const wrapper = env.render(CatalogPage);
    await flushPromises();

    expect(wrapper.text()).toContain('Café Especial');
    expect(wrapper.text()).toContain('Agotado');

    await wrapper.find('input[type="search"]').setValue('inexistente');
    expect(wrapper.text()).toContain('Todavía no hay productos.');

    const failing = await createMountEnv({ catalogFails: true });
    const errWrapper = failing.render(CatalogPage);
    await flushPromises();
    expect(errWrapper.find('[role="alert"]').text()).toContain('No pudimos cargar el catálogo.');
  });
});

describe('ProductPage', () => {
  it('inicia pago con Pagar con tarjeta de crédito o agrega a la bolsa', async () => {
    const item = sampleProduct();
    const cartGw = fakeCartGateway({
      addLine: [
        Result.ok(
          cart({
            lines: [
              {
                productId: 'p1',
                name: item.name,
                unitPriceInCents: item.priceInCents,
                quantity: 1,
                availableUnits: 4,
                image: item.image,
              },
            ],
          }),
        ),
        Result.ok(
          cart({
            lines: [
              {
                productId: 'p1',
                name: item.name,
                unitPriceInCents: item.priceInCents,
                quantity: 1,
                availableUnits: 4,
                image: item.image,
              },
            ],
          }),
        ),
      ],
    });
    const env = await createMountEnv({
      products: [item],
      cartGateway: cartGw.gateway,
      initialPath: '/products/p1',
    });
    const wrapper = env.render(ProductPage, { props: { id: 'p1' } });
    await flushPromises();

    expect(wrapper.text()).toContain('Pagar con tarjeta de crédito');
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(env.router.currentRoute.value.name).toBe('checkout');

    const buttons = wrapper.findAll('button');
    const addBtn = buttons.find((b) => b.text().includes('Agregar'));
    await addBtn?.trigger('click');
    await flushPromises();
    expect(env.router.currentRoute.value.name).toBe('cart');
  });

  it('muestra estado faltante o de error cuando el producto no existe', async () => {
    const env = await createMountEnv({ products: [], initialPath: '/products/p99' });
    const missing = env.render(ProductPage, { props: { id: 'p99' } });
    await flushPromises();
    expect(missing.find('[role="alert"]').text()).toContain('Ese producto no está en el catálogo.');

    const down = await createMountEnv({ catalogFails: true, initialPath: '/products/p1' });
    const err = down.render(ProductPage, { props: { id: 'p1' } });
    await flushPromises();
    expect(err.find('[role="alert"]').text()).toContain('No pudimos cargar el catálogo.');
  });
});
