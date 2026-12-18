/// <reference types="node" />
import { afterEach, describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';

import { installFakeFetch, type FetchCall } from '@test/fake-fetch';
import { paymentView } from '@test/fake-payment-gateway';

import { chargeCheckout } from './application/charge-checkout';
import { tokenizeCard } from './application/tokenize-card';
import { trackOrder } from './application/track-order';
import { createHttpCardTokenizer } from './infrastructure/http-card-tokenizer';
import { createHttpOrderTracker } from './infrastructure/http-order-tracker';
import { createHttpPaymentGateway } from './infrastructure/http-payment.gateway';

const API = 'https://api.shop.test';
const GATEWAY = 'https://gateway.test';
const card = {
  number: '4242 4242 4242 4242',
  expiry: '12/29',
  cvv: '987',
  holder: 'Ada Lovelace',
};
const secrets = ['4242424242424242', '4242 4242 4242 4242', '987', 'Ada Lovelace', '12/29'];

let restore = () => {};

afterEach(() => restore());

function serialize(call: FetchCall): string {
  const headers = [...new Headers(call.init.headers).entries()].flat().join(' ');
  return [call.url, headers, typeof call.init.body === 'string' ? call.init.body : ''].join(' ');
}

async function buy() {
  const fake = installFakeFetch({
    '/api/payments/acceptance': {
      status: 200,
      body: {
        acceptanceToken: 'acc_1',
        publicKey: 'pub_test_1',
        tokenizeUrl: `${GATEWAY}/v1/tokens/cards`,
      },
    },
    'POST /v1/tokens/cards': { status: 201, body: { data: { id: 'tok_test_1' } } },
    'POST /api/checkout-sessions/current/payments': {
      status: 200,
      body: paymentView({ status: 'APPROVED' }),
    },
    '/api/orders/ref-1': { status: 200, body: paymentView({ status: 'APPROVED' }) },
  });
  restore = fake.restore;

  const tokens = await tokenizeCard(createHttpCardTokenizer(API), card, new Date(2026, 11, 17));
  if (!tokens.ok) throw new Error('la tokenización del escenario debía pasar');
  await chargeCheckout(createHttpPaymentGateway(API), tokens.value, 'key-12345');
  await trackOrder(createHttpOrderTracker(API), 'ref-1', 'track-1');
  return fake.calls;
}

describe('la tarjeta solo viaja a la pasarela', () => {
  it('ninguna petición al API lleva número, CVV, vencimiento ni titular', async () => {
    const calls = await buy();
    const apiCalls = calls.filter((call) => call.url.startsWith(API));

    expect(apiCalls.map((call) => new URL(call.url).pathname)).toEqual([
      '/api/payments/acceptance',
      '/api/checkout-sessions/current/payments',
      '/api/orders/ref-1',
    ]);
    for (const call of apiCalls) {
      const sent = serialize(call);
      for (const secret of secrets) expect(sent).not.toContain(secret);
    }
  });

  it('la pasarela recibe la tarjeta sin cookies de la tienda', async () => {
    const calls = await buy();
    const gatewayCalls = calls.filter((call) => call.url.startsWith(GATEWAY));

    expect(gatewayCalls).toHaveLength(1);
    expect(gatewayCalls[0].init.credentials).toBe('omit');
    expect(serialize(gatewayCalls[0])).toContain('4242424242424242');
  });

  it('el cobro lleva solo los tokens y una clave de idempotencia', async () => {
    const calls = await buy();
    const charge = calls.find((call) => call.url.endsWith('/current/payments'))!;

    expect(JSON.parse(charge.init.body as string)).toEqual({
      cardToken: 'tok_test_1',
      acceptanceToken: 'acc_1',
    });
    expect(new Headers(charge.init.headers).get('Idempotency-Key')).toBe('key-12345');
  });
});

describe('plantillas del pago', () => {
  const source = (name: string) =>
    readFileSync(new URL(`./presentation/components/${name}`, import.meta.url), 'utf8');

  it('el desafío 3DS corre aislado del origen de la tienda', () => {
    const iframes = source('PaymentResult.vue').match(/<iframe[\s\S]*?\/>/g) ?? [];

    expect(iframes).toHaveLength(1);
    expect(iframes[0]).toMatch(/\ssandbox="allow-scripts allow-forms"/);
    expect(iframes[0]).not.toContain('allow-same-origin');
    expect(iframes[0]).toContain('referrerpolicy="no-referrer"');
  });

  it('el CVV se escribe oculto y el navegador no autocompleta número ni CVV', () => {
    const modal = source('CardModal.vue');
    const input = (id: string) => modal.match(new RegExp(`<InputText[^>]*id="${id}"[^>]*>`))?.[0];

    expect(input('card-cvv')).toMatch(/type="password"/);
    expect(input('card-cvv')).toMatch(/autocomplete="off"/);
    expect(input('card-number')).toMatch(/autocomplete="off"/);
  });

  it('el resumen corre en un Backdrop accesible y muestra logos SVG de Visa y Mastercard', () => {
    const backdrop = source('BackdropSheet.vue');
    const logo = source('CardBrandLogo.vue');
    const flow = source('PaymentFlow.vue');

    expect(backdrop).toContain('role="dialog"');
    expect(backdrop).toContain('aria-modal="true"');
    expect(flow).toContain('<BackdropSheet');
    expect(logo).toContain('#1a1f71');
    expect(logo).toContain('#eb001b');
  });

  it('index.html no carga fuentes ni hojas de estilo de terceros para respetar CSP self', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');

    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(html).not.toMatch(/https?:\/\//);
  });
});
