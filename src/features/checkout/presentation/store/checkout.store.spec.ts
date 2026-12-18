import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';
import { createStore } from 'vuex';

import { Result } from '@/shared/domain/result';
import { cart, fakeCartGateway, quote, transaction } from '@test/fake-cart-gateway';

import type { CheckoutLine } from '../../domain/cart';
import { useCheckout } from '../composables/use-checkout';
import { createCheckoutStore, type CheckoutState } from './checkout.store';

const line = { productId: 'p1', quantity: 2 } as CheckoutLine;

function setup(replies: Parameters<typeof fakeCartGateway>[0] = {}) {
  const { gateway, calls } = fakeCartGateway(replies);
  const store = createStore<{ checkout: CheckoutState }>({
    modules: { checkout: createCheckoutStore(gateway) },
  });
  return { store, calls };
}

describe('checkout store', () => {
  it('rearma el carrito de la cookie al recargar', async () => {
    const { store } = setup({ current: [Result.ok(cart({ lines: [line] }))] });

    await store.dispatch('checkout/load');

    expect(store.state.checkout).toEqual({
      cart: cart({ lines: [line] }),
      quote: null,
      transaction: null,
      status: 'ready',
    });
  });

  it('rehidrata la transacción pendiente y la cotización tras un F5', async () => {
    const withShipping = cart({
      lines: [line],
      addressLine: 'Calle 1',
      city: 'Cali',
      region: 'Valle',
      shippingMethod: 'URBAN',
    });
    const { store, calls } = setup({
      current: [Result.ok(withShipping)],
      latestPayment: [Result.ok(transaction())],
    });

    await store.dispatch('checkout/load');

    expect(calls).toEqual(['current', 'latestPayment', 'delivery URBAN Calle 1']);
    expect(store.state.checkout.transaction).toEqual(transaction());
    expect(store.state.checkout.quote).toEqual(quote());
  });

  it('queda listo sin carrito cuando no hay sesión, y en error si el API cae', async () => {
    const empty = setup();
    const down = setup({ current: [Result.fail('UNAVAILABLE')] });

    await expect(empty.store.dispatch('checkout/load')).resolves.toBeNull();
    await expect(down.store.dispatch('checkout/load')).resolves.toBeNull();

    expect(empty.store.state.checkout.status).toBe('ready');
    expect(down.store.state.checkout.status).toBe('error');
  });

  it('carga la sesión antes de agregar la primera línea', async () => {
    const { store, calls } = setup({ addLine: [Result.ok(cart({ lines: [line] }))] });

    await expect(store.dispatch('checkout/add', { productId: 'p1', quantity: 2 })).resolves.toEqual(
      cart({ lines: [line] }),
    );

    expect(calls).toEqual(['current', 'open', 'add p1 2']);
    expect(store.state.checkout.cart?.lines).toEqual([line]);
  });

  it('agrega sobre la sesión ya cargada', async () => {
    const { store, calls } = setup({ current: [Result.ok(cart())] });

    await store.dispatch('checkout/load');
    await store.dispatch('checkout/add', { productId: 'p1', quantity: 1 });

    expect(calls).toEqual(['current', 'latestPayment', 'add p1 1']);
  });

  it('relee el carrito y marca el error si un cambio falla', async () => {
    const { store, calls } = setup({
      current: [Result.ok(cart()), Result.ok(cart({ lines: [line] }))],
      changeLine: [Result.fail('REJECTED')],
    });

    await store.dispatch('checkout/load');
    await expect(
      store.dispatch('checkout/setQuantity', { productId: 'p1', quantity: 3 }),
    ).resolves.toBeNull();

    expect(calls).toEqual(['current', 'latestPayment', 'change p1 3', 'current', 'latestPayment']);
    expect(store.state.checkout).toEqual({
      cart: cart({ lines: [line] }),
      quote: null,
      transaction: null,
      status: 'error',
    });
  });

  it('cambia la cantidad y quita líneas', async () => {
    const { store, calls } = setup();

    await store.dispatch('checkout/setQuantity', { productId: 'p1', quantity: 4 });
    await store.dispatch('checkout/remove', 'p1');

    expect(calls).toEqual(['change p1 4', 'remove p1']);
    expect(store.state.checkout.status).toBe('ready');
  });
});

describe('contacto en el store', () => {
  const contact = {
    email: 'ada@example.com',
    addressLine: 'Calle 1',
    city: 'Cali',
    region: 'Valle',
  };

  it('guarda el contacto en el carrito de la sesión', async () => {
    const { store } = setup();

    await expect(store.dispatch('checkout/saveContact', contact)).resolves.toEqual(
      cart({ guestEmail: 'ada@example.com' }),
    );
    expect(store.state.checkout.cart?.guestEmail).toBe('ada@example.com');
  });

  it('deja el carrito intacto si el contacto no se guarda', async () => {
    const { store } = setup({
      current: [Result.ok(cart({ lines: [line] }))],
      saveContact: [Result.fail('REJECTED')],
    });

    await store.dispatch('checkout/load');
    await expect(store.dispatch('checkout/saveContact', contact)).resolves.toBeNull();

    expect(store.state.checkout).toEqual({
      cart: cart({ lines: [line] }),
      quote: null,
      transaction: null,
      status: 'ready',
    });
  });
});

describe('entrega y transacción en el store', () => {
  // El store muta el carrito que recibe; cada prueba arma el suyo.
  const withAddress = () =>
    cart({ lines: [line], addressLine: 'Calle 1', city: 'Cali', region: 'Valle' });

  it('guarda la cotización y la modalidad elegida', async () => {
    const { store, calls } = setup({ current: [Result.ok(withAddress())] });

    await store.dispatch('checkout/load');
    await expect(store.dispatch('checkout/quoteDelivery', 'NATIONAL')).resolves.toEqual(quote());

    expect(calls).toEqual(['current', 'latestPayment', 'delivery NATIONAL Calle 1']);
    expect(store.state.checkout.quote).toEqual(quote());
    expect(store.state.checkout.cart?.shippingMethod).toBe('NATIONAL');
  });

  it('descarta la cotización cuando cambia el carrito', async () => {
    const { store } = setup({ current: [Result.ok(withAddress())] });

    await store.dispatch('checkout/load');
    await store.dispatch('checkout/quoteDelivery', 'URBAN');
    await store.dispatch('checkout/setQuantity', { productId: 'p1', quantity: 3 });

    expect(store.state.checkout.quote).toBeNull();
  });

  it('no cotiza sin carrito ni guarda nada si el API falla', async () => {
    const empty = setup();
    const down = setup({
      current: [Result.ok(withAddress())],
      saveDelivery: [Result.fail('UNAVAILABLE')],
    });

    await expect(empty.store.dispatch('checkout/quoteDelivery', 'URBAN')).resolves.toBeNull();
    await down.store.dispatch('checkout/load');
    await expect(down.store.dispatch('checkout/quoteDelivery', 'URBAN')).resolves.toBeNull();

    expect(empty.calls).toEqual([]);
    expect(down.store.state.checkout.quote).toBeNull();
    expect(down.store.state.checkout.cart?.shippingMethod).toBeNull();
  });

  it('acepta una cotización aunque no haya carrito y registra o limpia transacciones', async () => {
    const { store } = setup();

    store.commit('checkout/quoted', { method: 'URBAN', quote: quote() });
    await store.dispatch('checkout/recordTransaction', transaction({ status: 'APPROVED' }));
    expect(store.state.checkout).toEqual({
      cart: null,
      quote: quote(),
      transaction: transaction({ status: 'APPROVED' }),
      status: 'idle',
    });

    await store.dispatch('checkout/clearTransaction');
    expect(store.state.checkout.transaction).toBeNull();
  });
});

describe('useCheckout', () => {
  it('expone el carrito, la transacción, el conteo de unidades y las acciones', async () => {
    const { store, calls } = setup({
      current: [Result.ok(cart({ lines: [line, { ...line, productId: 'p2', quantity: 3 }] }))],
    });
    const checkout = createApp({ render: () => null })
      .use(store)
      .runWithContext(() => useCheckout());

    expect(checkout.lines.value).toEqual([]);
    await checkout.load();
    expect(checkout.units.value).toBe(5);
    expect(checkout.status.value).toBe('ready');
    expect(checkout.cart.value?.id).toBe('s1');
    await checkout.recordTransaction(transaction());
    expect(checkout.transaction.value).toEqual(transaction());
    await checkout.clearTransaction();
    expect(checkout.transaction.value).toBeNull();
    await checkout.add({ productId: 'p3', quantity: 1 });
    await checkout.setQuantity({ productId: 'p3', quantity: 2 });
    await checkout.remove('p3');
    await checkout.saveContact({ email: 'a@b.co', addressLine: 'x', city: 'y', region: 'z' });
    expect(checkout.quote.value).toBeNull();
    await checkout.quoteDelivery('URBAN');

    expect(calls).toEqual([
      'current',
      'latestPayment',
      'add p3 1',
      'change p3 2',
      'remove p3',
      'contact a@b.co',
    ]);
  });
});
