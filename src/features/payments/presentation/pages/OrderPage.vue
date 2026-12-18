<script setup lang="ts">
import Button from 'primevue/button';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatCop } from '@/shared/presentation/format-cop';

import { trackErrorKey } from '../../domain/order';
import { paymentStatusMessageKey, paymentStatusTone } from '../../domain/payment';
import { useOrderTracker } from '../composables/payment-ports';
import { useOrderTracking } from '../composables/use-order-tracking';
import '../styles/payment.css';

const props = defineProps<{ reference: string; token: string | null }>();

const { t, locale } = useI18n();
const { order, failure, load, stop } = useOrderTracking(useOrderTracker());
const tone = computed(
  () => order.value && `quote-sheet__status--${paymentStatusTone(order.value.status)}`,
);

watch(
  () => [props.reference, props.token] as const,
  ([reference, token]) => {
    stop();
    void load(reference, token);
  },
  { immediate: true },
);
</script>

<template>
  <section class="order-page">
    <Button
      as="router-link"
      :to="{ name: 'catalog' }"
      :label="t('backToCatalog')"
      text
      icon="pi pi-arrow-left"
    />
    <h1>{{ t('trackingTitle') }}</h1>

    <p v-if="failure" class="quote-sheet__status quote-sheet__status--error" role="alert">
      {{ t(trackErrorKey(failure)) }}
    </p>
    <div v-else-if="order" class="quote-sheet quote-sheet--result">
      <p class="quote-sheet__status" :class="tone" role="status">
        {{ t(paymentStatusMessageKey(order.status)) }}
      </p>
      <div class="quote-sheet__card" role="group" :aria-label="t('trackingTitle')">
        <p class="quote-sheet__payment-ref">
          <span class="quote-sheet__label">{{ t('paymentReference') }}</span>
          <span class="quote-sheet__value">{{ order.reference }}</span>
        </p>
        <div v-if="order.delivery" class="quote-sheet__row">
          <span class="quote-sheet__label">{{ t('deliveryStatus') }}</span>
          <span class="quote-sheet__value">{{ order.delivery.status }}</span>
        </div>
        <div v-if="order.delivery?.addressLine" class="quote-sheet__row">
          <span class="quote-sheet__label">{{ t('address') }}</span>
          <span class="quote-sheet__value">
            {{ order.delivery.addressLine }}, {{ order.delivery.city }}
          </span>
        </div>
        <div class="quote-sheet__total">
          <span class="quote-sheet__total-label">{{ t('total') }}</span>
          <span class="quote-sheet__total-value">
            {{ formatCop(order.amountInCents, locale) }}
          </span>
        </div>
      </div>
    </div>
    <p v-else role="status">{{ t('orderLoading') }}</p>
  </section>
</template>
