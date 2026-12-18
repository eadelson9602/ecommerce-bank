import { defineAsyncComponent } from 'vue';

export type { CardBrand } from './domain/card';
export type { CardTokenizer } from './domain/card-tokenizer';
export type { OrderTracker, TrackedDelivery, TrackedOrder } from './domain/order';
export type { PaymentStatus, PaymentStep, PaymentView } from './domain/payment';
export type { PaymentGateway } from './domain/payment.gateway';
export { createHttpCardTokenizer } from './infrastructure/http-card-tokenizer';
export { createHttpOrderTracker } from './infrastructure/http-order-tracker';
export { createHttpPaymentGateway } from './infrastructure/http-payment.gateway';
export {
  CARD_TOKENIZER,
  ORDER_TRACKER,
  PAYMENT_GATEWAY,
} from './presentation/composables/payment-ports';
export type { RestoredPayment } from './presentation/composables/use-payment';
export { paymentRoutes } from './presentation/routes';

// Diferido: el arranque importa este index por los puertos y no debe cargar los diálogos.
export const PaymentFlow = defineAsyncComponent(
  () => import('./presentation/components/PaymentFlow.vue'),
);
