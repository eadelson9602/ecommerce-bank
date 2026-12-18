<script setup lang="ts">
import Checkbox from 'primevue/checkbox';
import Dialog from 'primevue/dialog';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import type { DeliveryQuote } from '@/features/checkout';

import type { PaymentStep } from '../../domain/payment';
import type { TokenizedCard } from '../composables/use-card-form';
import '../styles/payment.css';
import CardModal from './CardModal.vue';
import QuoteSheet from './QuoteSheet.vue';

defineProps<{ quote: DeliveryQuote }>();
const step = defineModel<PaymentStep | null>('step', { required: true });

const { t } = useI18n();
const card = ref<TokenizedCard | null>(null);
const accepted = ref(false);

// El modelo `step` se actualiza recién cuando el padre re-renderiza; por eso el cierre del
// formulario mira la tarjeta local para distinguir "canceló" de "ya tokenizó".
const cardOpen = computed({
  get: () => step.value === 'card',
  set: (open) => {
    if (!open && !card.value) step.value = null;
  },
});

function ready(next: TokenizedCard) {
  card.value = next;
  accepted.value = false;
  step.value = 'summary';
}

function onSummaryVisible(visible: boolean) {
  if (visible) return;
  card.value = null;
  step.value = null;
}
</script>

<template>
  <CardModal v-model:open="cardOpen" @ready="ready" />
  <Dialog
    :visible="step === 'summary'"
    modal
    :draggable="false"
    dismissable-mask
    block-scroll
    :header="t('summaryTitle')"
    @update:visible="onSummaryVisible"
  >
    <div class="quote-sheet">
      <QuoteSheet :quote="quote" :label="t('summaryTitle')" />
      <div v-if="card" class="quote-sheet__brand">
        <span class="quote-sheet__brand-chip">{{ card.brand }}</span>
      </div>
      <label class="quote-sheet__accept choice" for="accept-rules">
        <Checkbox v-model="accepted" binary input-id="accept-rules" />
        <span>{{ t('acceptRules') }}</span>
      </label>
    </div>
  </Dialog>
</template>
