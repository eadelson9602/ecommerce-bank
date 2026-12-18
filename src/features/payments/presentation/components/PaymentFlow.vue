<script setup lang="ts">
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

import type { DeliveryQuote } from '@/features/checkout';

import type { CardBrand } from '../../domain/card';
import type { CardTokens } from '../../domain/card-tokenizer';
import {
  canPay,
  canRetry,
  failureMessageKey,
  type PaymentStep,
  type PaymentView,
} from '../../domain/payment';
import { usePaymentGateway } from '../composables/payment-ports';
import type { TokenizedCard } from '../composables/use-card-form';
import { usePayment, type RestoredPayment } from '../composables/use-payment';
import { useRedirectCountdown } from '../composables/use-redirect-countdown';
import '../styles/payment.css';
import BackdropSheet from './BackdropSheet.vue';
import CardBrandLogo from './CardBrandLogo.vue';
import CardModal from './CardModal.vue';
import PaymentResult from './PaymentResult.vue';
import QuoteSheet from './QuoteSheet.vue';

const props = defineProps<{
  quote: DeliveryQuote;
  productId: string | null;
  restoredPayment?: RestoredPayment | null;
}>();
const step = defineModel<PaymentStep | null>('step', { required: true });
const emit = defineEmits<{
  approved: [payment: PaymentView];
  paymentChange: [payment: PaymentView];
  dismissed: [];
}>();

const { t } = useI18n();
const router = useRouter();
const { payment, failure, charging, busy, pay, hydrate, reset } = usePayment(usePaymentGateway(), {
  onPaymentChange: (view) => emit('paymentChange', view),
  onApproved: (view) => emit('approved', view),
});
// El token es de un solo uso: se suelta al cobrar. La marca se queda para el resultado.
const tokens = ref<CardTokens | null>(null);
const brand = ref<CardBrand | null>(null);
const accepted = ref(false);

watch(
  () => props.restoredPayment,
  (restored) => {
    if (!restored) return;
    hydrate(restored);
    step.value = 'summary';
  },
  { immediate: true },
);

const payable = computed(() =>
  canPay({
    accepted: accepted.value,
    hasToken: tokens.value !== null,
    busy: busy.value,
    totalInCents: props.quote.totalInCents,
  }),
);
const title = computed(() => t(payment.value ? 'resultTitle' : 'summaryTitle'));
const returnTarget = computed(() =>
  props.productId ? { name: 'product', params: { id: props.productId } } : { name: 'catalog' },
);
const approvedOnScreen = computed(
  () => step.value === 'summary' && payment.value?.status === 'APPROVED',
);
const { remaining: redirectIn } = useRedirectCountdown(approvedOnScreen, () =>
  leave(returnTarget.value),
);

// El modelo `step` se actualiza recién cuando el padre re-renderiza; por eso el cierre del
// formulario mira el token local para distinguir "canceló" de "ya tokenizó".
const cardOpen = computed({
  get: () => step.value === 'card',
  set: (open) => {
    if (!open && !tokens.value) step.value = null;
  },
});

function forget() {
  reset();
  tokens.value = null;
  brand.value = null;
  accepted.value = false;
}

function ready({ brand: next, ...card }: TokenizedCard) {
  tokens.value = card;
  brand.value = next;
  accepted.value = false;
  step.value = 'summary';
}

async function submit() {
  if (!payable.value || !tokens.value) return;
  const next = tokens.value;
  tokens.value = null;
  await pay(next);
}

function retry() {
  forget();
  emit('dismissed');
  step.value = 'card';
}

function onSummaryVisible(visible: boolean) {
  if (visible || busy.value) return;
  const wasApproved = payment.value?.status === 'APPROVED';
  forget();
  emit('dismissed');
  step.value = null;
  if (wasApproved) void router.push(returnTarget.value);
}

function leave(to: Parameters<typeof router.push>[0]) {
  forget();
  emit('dismissed');
  step.value = null;
  void router.push(to);
}
</script>

<template>
  <CardModal v-model:open="cardOpen" @ready="ready" />
  <BackdropSheet
    :visible="step === 'summary'"
    :closable="!busy"
    :title="title"
    :subtitle="t('stepPay')"
    @update:visible="onSummaryVisible"
  >
    <PaymentResult
      v-if="payment"
      :payment="payment"
      :quote="quote"
      :brand="brand"
      :redirect-in="redirectIn"
    />
    <div v-else class="quote-sheet">
      <QuoteSheet :quote="quote" :label="t('summaryTitle')" />
      <div v-if="brand" class="quote-sheet__brand">
        <CardBrandLogo :brand="brand" />
      </div>
      <label class="quote-sheet__accept choice" for="accept-rules">
        <Checkbox v-model="accepted" binary input-id="accept-rules" :disabled="busy || !tokens" />
        <span>{{ t('acceptRules') }}</span>
      </label>
      <p v-if="failure" class="quote-sheet__status quote-sheet__status--error" role="alert">
        {{ t(failureMessageKey(failure)) }}
      </p>
      <p v-else-if="charging" class="quote-sheet__status quote-sheet__status--info" role="status">
        {{ t('payBusy') }}
      </p>
    </div>

    <template #footer>
      <div v-if="payment" class="quote-sheet__actions">
        <Button
          v-if="payment.trackingToken"
          :label="t('tracking')"
          text
          @click="
            leave({
              name: 'order',
              params: { reference: payment.reference },
              query: { token: payment.trackingToken },
            })
          "
        />
        <Button v-if="canRetry(payment)" :label="t('tryAgain')" outlined @click="retry" />
        <Button
          v-if="payment.status === 'APPROVED'"
          :label="t('backToProduct')"
          icon="pi pi-arrow-left"
          @click="leave(returnTarget)"
        />
        <Button v-else :label="t('backToCatalog')" text @click="leave({ name: 'catalog' })" />
      </div>
      <div v-else class="quote-sheet__actions">
        <Button v-if="failure" :label="t('tryAgain')" outlined @click="retry" />
        <Button :label="t('pay')" :disabled="!payable" :loading="charging" @click="submit" />
      </div>
    </template>
  </BackdropSheet>
</template>
