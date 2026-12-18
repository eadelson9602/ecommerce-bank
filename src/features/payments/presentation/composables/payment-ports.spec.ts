import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { fakePaymentGateway } from '@test/fake-payment-gateway';

import type { CardTokenizer } from '../../domain/card-tokenizer';
import {
  CARD_TOKENIZER,
  PAYMENT_GATEWAY,
  useCardTokenizer,
  usePaymentGateway,
} from './payment-ports';

const root = { render: () => null };
const tokenizer: CardTokenizer = { tokenize: () => Promise.reject(new Error('sin uso')) };

describe('puertos del pago', () => {
  it('toma los puertos provistos por la app', () => {
    const { gateway } = fakePaymentGateway();
    const app = createApp(root)
      .provide(CARD_TOKENIZER, tokenizer)
      .provide(PAYMENT_GATEWAY, gateway);

    expect(app.runWithContext(() => useCardTokenizer())).toBe(tokenizer);
    expect(app.runWithContext(() => usePaymentGateway())).toBe(gateway);
  });

  it('falla claro si la app no los provee', () => {
    const app = createApp(root);

    expect(() => app.runWithContext(() => useCardTokenizer())).toThrow('CARD_TOKENIZER');
    expect(() => app.runWithContext(() => usePaymentGateway())).toThrow('PAYMENT_GATEWAY');
  });
});
