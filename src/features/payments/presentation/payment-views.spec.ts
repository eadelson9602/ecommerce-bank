/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { flushPromises } from '@vue/test-utils';

import { Result } from '@/shared/domain/result';
import { quote } from '@test/fake-cart-gateway';
import { fakePaymentGateway, paymentView } from '@test/fake-payment-gateway';
import { createMountEnv } from '@test/mount-helper';

import BackdropSheet from './components/BackdropSheet.vue';
import CardBrandLogo from './components/CardBrandLogo.vue';
import CardModal from './components/CardModal.vue';
import PaymentFlow from './components/PaymentFlow.vue';
import PaymentResult from './components/PaymentResult.vue';
import QuoteSheet from './components/QuoteSheet.vue';
import OrderPage from './pages/OrderPage.vue';

describe('CardBrandLogo, QuoteSheet y BackdropSheet', () => {
  it('renderiza emblemas SVG diferenciados para Visa y Mastercard y desglose COP', async () => {
    const env = await createMountEnv();
    const visa = env.render(CardBrandLogo, { props: { brand: 'visa' } });
    const mc = env.render(CardBrandLogo, { props: { brand: 'mastercard' } });
    expect(visa.text()).toBe('Visa');
    expect(visa.html()).toContain('#1a1f71');
    expect(mc.text()).toBe('Mastercard');
    expect(mc.html()).toContain('#eb001b');

    const full = env.render(QuoteSheet, { props: { quote: quote(), label: 'Resumen' } });
    expect(full.text()).toContain('Subtotal');
    const solo = env.render(QuoteSheet, {
      props: {
        quote: {
          productSubtotalInCents: 0,
          baseFeeInCents: 0,
          shippingInCents: 0,
          totalInCents: 2_840_000,
        },
        label: 'Resumen',
      },
    });
    expect(solo.find('.quote-sheet__total--solo').exists()).toBe(true);
  });

  it('controla el BackdropSheet con tecla Escape y respeta bloqueo cuando está ocupado', async () => {
    const env = await createMountEnv();
    const locked = env.render(BackdropSheet, {
      props: { visible: true, title: 'Ocupado', closable: false },
      attachTo: document.body,
    });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(locked.emitted('update:visible')).toBeUndefined();
    locked.unmount();

    const sheet = env.render(BackdropSheet, {
      props: { visible: true, title: 'Resumen', subtitle: 'Pago', closable: true },
      slots: { default: '<p>Cuerpo</p>', footer: '<button>Pie</button>' },
      attachTo: document.body,
    });
    expect(document.body.querySelector('[role="dialog"]')?.textContent).toContain('Resumen');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(sheet.emitted('update:visible')?.[0]).toEqual([false]);
    sheet.unmount();
  });
});

describe('PaymentResult, CardModal, PaymentFlow y OrderPage', () => {
  it('renderiza resultado con 3DS aislado y seguimiento con entrega ASIGNADA o error', async () => {
    const env = await createMountEnv({ initialPath: '/orders/ref-1?token=tok-1' });
    const result = env.render(PaymentResult, {
      props: {
        payment: paymentView({ status: 'PENDING', threeDsHtml: '<form></form>' }),
        quote: quote(),
        brand: 'visa',
      },
    });
    expect(result.find('iframe.challenge').exists()).toBe(true);
    expect(result.text()).toContain('Visa');

    const order = env.render(OrderPage, { props: { reference: 'ref-1', token: 'tok-1' } });
    await flushPromises();
    expect(order.text()).toContain('ASIGNADA');
    expect(order.text()).toContain('Bogotá');

    const deniedEnv = await createMountEnv({
      orderTracker: { track: () => Promise.resolve(Result.fail('FORBIDDEN')) },
    });
    const denied = deniedEnv.render(OrderPage, { props: { reference: 'ref-1', token: null } });
    await flushPromises();
    expect(denied.find('[role="alert"]').text()).toContain('Este enlace no permite ver la compra.');
  });

  it('tokeniza en CardModal, cobra en PaymentFlow y redirige al producto al aprobarse', async () => {
    const payGw = fakePaymentGateway({
      charge: [Result.ok(paymentView({ status: 'APPROVED' }))],
    });
    const env = await createMountEnv({ paymentGateway: payGw.gateway });
    const flow = env.render(PaymentFlow, {
      props: { step: 'card', quote: quote(), productId: 'p1' },
      attachTo: document.body,
    });
    await flushPromises();

    const modal = flow.findComponent(CardModal);
    const numInput = document.body.querySelector<HTMLInputElement>('#card-number');
    const expInput = document.body.querySelector<HTMLInputElement>('#card-expiry');
    const cvvInput = document.body.querySelector<HTMLInputElement>('#card-cvv');
    const nameInput = document.body.querySelector<HTMLInputElement>('#card-name');
    if (numInput && expInput && cvvInput && nameInput) {
      numInput.value = '4242424242424242';
      numInput.dispatchEvent(new Event('input'));
      expInput.value = '1229';
      expInput.dispatchEvent(new Event('input'));
      cvvInput.value = '123';
      cvvInput.dispatchEvent(new Event('input'));
      nameInput.value = 'Ada Lovelace';
      nameInput.dispatchEvent(new Event('input'));
    }
    await flushPromises();
    expect(document.body.querySelector('[data-brand="visa"]')).not.toBeNull();

    document.body.querySelector<HTMLFormElement>('#card-form')?.dispatchEvent(new Event('submit'));
    await flushPromises();
    expect(modal.exists()).toBe(true);

    await flow.setProps({ step: 'summary' });
    await flushPromises();
    const accept = document.body.querySelector<HTMLInputElement>('#accept-rules');
    accept?.click();
    await flushPromises();

    const payBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Pagar',
    );
    payBtn?.click();
    await flushPromises();
    expect(document.body.textContent).toContain('Te llevamos al producto en 8 s');

    const backBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Volver al producto'),
    );
    expect(backBtn).toBeDefined();
    backBtn?.click();
    await flushPromises();

    expect(env.router.currentRoute.value.name).toBe('product');
    flow.unmount();
  });
});
