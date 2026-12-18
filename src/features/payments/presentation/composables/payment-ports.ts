import { inject, type InjectionKey } from 'vue';

import type { CardTokenizer } from '../../domain/card-tokenizer';
import type { OrderTracker } from '../../domain/order';
import type { PaymentGateway } from '../../domain/payment.gateway';

// Los puertos del pago se entregan por provide/inject y no por el store: así los datos de la
// tarjeta y sus tokens nunca pasan por Vuex.
export const CARD_TOKENIZER: InjectionKey<CardTokenizer> = Symbol('card-tokenizer');
export const PAYMENT_GATEWAY: InjectionKey<PaymentGateway> = Symbol('payment-gateway');
export const ORDER_TRACKER: InjectionKey<OrderTracker> = Symbol('order-tracker');

function required<T>(key: InjectionKey<T>, name: string): T {
  const port = inject(key, null);
  if (!port) throw new Error(`Falta proveer ${name} en la app`);
  return port;
}

export function useCardTokenizer(): CardTokenizer {
  return required(CARD_TOKENIZER, 'CARD_TOKENIZER');
}

export function usePaymentGateway(): PaymentGateway {
  return required(PAYMENT_GATEWAY, 'PAYMENT_GATEWAY');
}

export function useOrderTracker(): OrderTracker {
  return required(ORDER_TRACKER, 'ORDER_TRACKER');
}
