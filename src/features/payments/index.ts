import { defineAsyncComponent } from 'vue';

export type { CardBrand } from './domain/card';
export type { CardTokenizer } from './domain/card-tokenizer';
export type { PaymentStep } from './domain/payment';
export { createHttpCardTokenizer } from './infrastructure/http-card-tokenizer';
export { CARD_TOKENIZER } from './presentation/composables/card-tokenizer';

// Diferido: el arranque importa este index por el tokenizador y no debe cargar los diálogos.
export const PaymentFlow = defineAsyncComponent(
  () => import('./presentation/components/PaymentFlow.vue'),
);
