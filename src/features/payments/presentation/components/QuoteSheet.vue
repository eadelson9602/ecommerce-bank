<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import type { DeliveryQuote } from '@/features/checkout';
import { formatCop } from '@/shared/presentation/format-cop';

const props = defineProps<{ quote: DeliveryQuote; totalInCents?: number; label: string }>();

const { t, locale } = useI18n();
const hasBreakdown = computed(
  () =>
    props.quote.productSubtotalInCents > 0 ||
    props.quote.baseFeeInCents > 0 ||
    props.quote.shippingInCents > 0,
);
const rows = computed(() =>
  hasBreakdown.value
    ? [
        { key: 'subtotal', cents: props.quote.productSubtotalInCents },
        { key: 'baseFee', cents: props.quote.baseFeeInCents },
        { key: 'shipping', cents: props.quote.shippingInCents },
      ]
    : [],
);

function money(cents: number): string {
  return formatCop(cents, locale.value);
}
</script>

<template>
  <div class="quote-sheet__card" role="group" :aria-label="label">
    <div v-for="row in rows" :key="row.key" class="quote-sheet__row">
      <span class="quote-sheet__label">{{ t(row.key) }}</span>
      <span class="quote-sheet__value">{{ money(row.cents) }}</span>
    </div>
    <div class="quote-sheet__total" :class="{ 'quote-sheet__total--solo': !hasBreakdown }">
      <span class="quote-sheet__total-label">{{ t('total') }}</span>
      <span class="quote-sheet__total-value">{{ money(totalInCents || quote.totalInCents) }}</span>
    </div>
  </div>
</template>
