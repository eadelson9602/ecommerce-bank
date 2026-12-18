<script setup lang="ts">
import Button from 'primevue/button';
import FloatLabel from 'primevue/floatlabel';
import Message from 'primevue/message';
import Select from 'primevue/select';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import type { ShippingMethod } from '../../domain/cart';
import {
  SHIPPING_LABEL_KEYS,
  SHIPPING_METHODS,
  defaultShippingMethod,
  type DeliveryQuote,
} from '../../domain/delivery';
import { useCheckout } from '../composables/use-checkout';

const emit = defineEmits<{ quoted: [quote: DeliveryQuote] }>();

const { t } = useI18n();
const checkout = useCheckout();
const method = ref<ShippingMethod>(
  defaultShippingMethod(checkout.cart.value ?? { shippingMethod: null }),
);
const quoting = ref(false);
const failed = ref(false);
const options = computed(() =>
  SHIPPING_METHODS.map((value) => ({ value, label: t(SHIPPING_LABEL_KEYS[value]) })),
);

watch(
  () => checkout.cart.value?.shippingMethod,
  (saved) => {
    if (saved) method.value = saved;
  },
);

async function review() {
  if (quoting.value) return;
  quoting.value = true;
  failed.value = false;
  const quote = await checkout.quoteDelivery(method.value);
  quoting.value = false;
  if (quote) emit('quoted', quote);
  else failed.value = true;
}
</script>

<template>
  <form class="checkout-form" @submit.prevent="review">
    <FloatLabel variant="on">
      <Select
        v-model="method"
        input-id="shipping-method"
        :options="options"
        option-label="label"
        option-value="value"
        fluid
        :disabled="quoting"
      />
      <label for="shipping-method">{{ t('shipping') }}</label>
    </FloatLabel>
    <p>{{ t('freeShippingHint') }}</p>
    <Message v-if="quoting" severity="info" :closable="false">{{ t('quoteBusy') }}</Message>
    <Message v-if="failed" severity="error" :closable="false">{{ t('quoteFailed') }}</Message>
    <Button
      type="submit"
      :label="t('payWithCard')"
      icon="pi pi-credit-card"
      :loading="quoting"
      :disabled="quoting"
    />
  </form>
</template>
