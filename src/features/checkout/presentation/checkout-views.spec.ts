/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { flushPromises } from '@vue/test-utils';

import { Result } from '@/shared/domain/result';
import { cart, fakeCartGateway, quote } from '@test/fake-cart-gateway';
import { createMountEnv, sampleProduct } from '@test/mount-helper';

import ContactForm from './components/ContactForm.vue';
import DeliveryForm from './components/DeliveryForm.vue';
import OrderAside from './components/OrderAside.vue';
import CartPage from './pages/CartPage.vue';
import CheckoutPage from './pages/CheckoutPage.vue';

const product = sampleProduct();
const sampleLine = {
  productId: product.id,
  name: product.name,
  unitPriceInCents: product.priceInCents,
  quantity: 2,
  availableUnits: product.availableUnits,
  image: product.image,
};

describe('CartPage y OrderAside', () => {
  it('muestra líneas del carrito, cambia cantidad, elimina y renderiza resumen lateral', async () => {
    const populated = cart({ lines: [sampleLine], productSubtotalInCents: 3_700_000 });
    const gw = fakeCartGateway({
      current: [Result.ok(populated)],
      changeLine: [Result.ok(populated)],
      removeLine: [Result.ok(cart())],
    });
    const env = await createMountEnv({ cartGateway: gw.gateway, initialPath: '/cart' });
    await env.store.dispatch('checkout/load');

    const aside = env.render(OrderAside, { props: { cart: populated } });
    expect(aside.text()).toContain('Café Especial');

    const page = env.render(CartPage);
    expect(page.text()).toContain('Café Especial');

    await page.find('button[aria-label="Una unidad más"]').trigger('click');
    await flushPromises();
    await page.find('.cart__remove').trigger('click');
    await flushPromises();

    expect(gw.calls).toContain('change p1 3');
    expect(gw.calls).toContain('remove p1');
    expect(page.text()).toContain('El carrito está vacío.');
  });
});

describe('ContactForm, DeliveryForm y CheckoutPage', () => {
  it('completa contacto, cotiza entrega con botón Pagar con tarjeta de crédito y navega pasos', async () => {
    const withLine = cart({ lines: [sampleLine], productSubtotalInCents: 3_700_000 });
    const withContact = cart({
      lines: [sampleLine],
      productSubtotalInCents: 3_700_000,
      guestEmail: 'ada@example.com',
      addressLine: 'Calle 10 # 20-30',
      city: 'Bogotá',
      region: 'Cundinamarca',
    });
    const gw = fakeCartGateway({
      current: [Result.ok(withLine)],
      saveContact: [Result.ok(withContact)],
      saveDelivery: [Result.ok(quote())],
    });
    const env = await createMountEnv({ cartGateway: gw.gateway, initialPath: '/checkout' });
    await env.store.dispatch('checkout/load');

    const page = env.render(CheckoutPage);
    await flushPromises();

    await page.find('#checkout-email').setValue('ada@example.com');
    await page.find('#checkout-addressLine').setValue('Calle 10 # 20-30');
    await page.find('#checkout-city').setValue('Bogotá');
    await page.find('#checkout-region').setValue('Cundinamarca');
    await page.findComponent(ContactForm).find('form').trigger('submit');
    await flushPromises();

    const deliveryForm = page.findComponent(DeliveryForm);
    expect(deliveryForm.text()).toContain('Pagar con tarjeta de crédito');
    await deliveryForm.find('form').trigger('submit');
    await flushPromises();

    expect(gw.calls).toContain('delivery URBAN Calle 10 # 20-30');
  });

  it('muestra error cuando falla la cotización de entrega', async () => {
    const withContact = cart({
      lines: [sampleLine],
      addressLine: 'Calle 1',
      city: 'Cali',
      region: 'Valle',
    });
    const gw = fakeCartGateway({
      current: [Result.ok(withContact)],
      saveDelivery: [Result.fail('UNAVAILABLE')],
    });
    const env = await createMountEnv({ cartGateway: gw.gateway });
    await env.store.dispatch('checkout/load');

    const wrapper = env.render(DeliveryForm);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('No pudimos calcular el envío');
  });
});
