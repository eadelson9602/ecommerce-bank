<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import type { DeliveryQuote } from '@/features/checkout';

import type { CardBrand } from '../../domain/card';
import { paymentStatusMessageKey, paymentStatusTone, type PaymentView } from '../../domain/payment';
import CardBrandLogo from './CardBrandLogo.vue';
import QuoteSheet from './QuoteSheet.vue';

const props = defineProps<{
  payment: PaymentView;
  quote: DeliveryQuote;
  brand: CardBrand | null;
  redirectIn?: number | null;
}>();

const { t } = useI18n();
const tone = computed(() => `quote-sheet__status--${paymentStatusTone(props.payment.status)}`);
</script>

<template>
  <div class="quote-sheet quote-sheet--result">
    <p class="quote-sheet__status" :class="tone" role="status">
      {{ t(paymentStatusMessageKey(payment.status)) }}
    </p>

    <QuoteSheet :quote="quote" :total-in-cents="payment.amountInCents" :label="t('resultTitle')" />

    <div v-if="brand" class="quote-sheet__brand">
      <CardBrandLogo :brand="brand" />
    </div>

    <p class="quote-sheet__payment-ref">
      <span class="quote-sheet__label">{{ t('paymentReference') }}</span>
      <span class="quote-sheet__value">{{ payment.reference }}</span>
    </p>

    <p
      v-if="payment.status === 'PENDING'"
      class="quote-sheet__status quote-sheet__status--info"
      role="status"
    >
      {{ t('payBusy') }}
    </p>

    <p
      v-if="payment.status === 'APPROVED' && redirectIn"
      class="quote-sheet__status quote-sheet__status--info"
      aria-live="polite"
    >
      {{ t('redirectingIn', { seconds: redirectIn }) }}
    </p>

    <template v-if="payment.threeDsHtml">
      <p class="mark">
        <CardBrandLogo v-if="brand" :brand="brand" />
        {{ t('challenge') }}
      </p>
      <!-- Sin allow-same-origin: el HTML del banco corre en un origen opaco y no ve la tienda. -->
      <iframe
        class="challenge"
        sandbox="allow-scripts allow-forms"
        referrerpolicy="no-referrer"
        :srcdoc="payment.threeDsHtml"
        :title="t('challenge')"
      />
    </template>
  </div>
</template>
