import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { fakePaymentGateway } from '@test/fake-payment-gateway';

import type { CardTokenizer } from '../../domain/card-tokenizer';
import type { OrderTracker } from '../../domain/order';
import {
  CARD_TOKENIZER,
  ORDER_TRACKER,
  PAYMENT_GATEWAY,
  useCardTokenizer,
  useOrderTracker,
  usePaymentGateway,
} from './payment-ports';

const root = { render: () => null };
const unused = () => Promise.reject(new Error('sin uso'));
const tokenizer: CardTokenizer = { tokenize: unused };
const tracker: OrderTracker = { track: unused };

describe('puertos del pago', () => {
  it('toma los puertos provistos por la app', () => {
    const { gateway } = fakePaymentGateway();
    const app = createApp(root)
      .provide(CARD_TOKENIZER, tokenizer)
      .provide(PAYMENT_GATEWAY, gateway)
      .provide(ORDER_TRACKER, tracker);

    expect(app.runWithContext(() => useCardTokenizer())).toBe(tokenizer);
    expect(app.runWithContext(() => usePaymentGateway())).toBe(gateway);
    expect(app.runWithContext(() => useOrderTracker())).toBe(tracker);
  });

  it('falla claro si la app no los provee', () => {
    const app = createApp(root);

    expect(() => app.runWithContext(() => useCardTokenizer())).toThrow('CARD_TOKENIZER');
    expect(() => app.runWithContext(() => usePaymentGateway())).toThrow('PAYMENT_GATEWAY');
    expect(() => app.runWithContext(() => useOrderTracker())).toThrow('ORDER_TRACKER');
  });
});
