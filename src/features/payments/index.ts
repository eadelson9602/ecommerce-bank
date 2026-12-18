import { defineAsyncComponent } from 'vue';

export type { CardBrand } from './domain/card';
export type { CardTokenizer } from './domain/card-tokenizer';
export type { PaymentStatus, PaymentStep, PaymentView } from './domain/payment';
export type { PaymentGateway } from './domain/payment.gateway';
export { createHttpCardTokenizer } from './infrastructure/http-card-tokenizer';
export { createHttpPaymentGateway } from './infrastructure/http-payment.gateway';
export { CARD_TOKENIZER, PAYMENT_GATEWAY } from './presentation/composables/payment-ports';

// Diferido: el arranque importa este index por los puertos y no debe cargar los diálogos.
export const PaymentFlow = defineAsyncComponent(
  () => import('./presentation/components/PaymentFlow.vue'),
);
