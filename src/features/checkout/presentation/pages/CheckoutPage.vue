<script setup lang="ts">
import Button from 'primevue/button';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useCatalog } from '@/features/catalog';
import { PaymentFlow, type PaymentStep, type PaymentView } from '@/features/payments';

import type { CheckoutCart } from '../../domain/cart';
import {
  canLeavePhase,
  contactFromCart,
  emptyContact,
  hasContact,
  initialPhase,
  type CheckoutPhase,
  type FormPhase,
} from '../../domain/contact';
import type { DeliveryQuote } from '../../domain/delivery';
import { fallbackQuoteForTransaction } from '../../domain/transaction';
import ContactForm from '../components/ContactForm.vue';
import DeliveryForm from '../components/DeliveryForm.vue';
import OrderAside from '../components/OrderAside.vue';
import { useCheckout } from '../composables/use-checkout';
import '../styles/cart.css';
import '../styles/checkout.css';

const { t } = useI18n();
const checkout = useCheckout();
const catalog = useCatalog();
const { cart, quote, transaction, status } = checkout;
const contact = ref(emptyContact());
const formPhase = ref<FormPhase>('contact');
const paymentStep = ref<PaymentStep | null>(null);
const phase = computed<CheckoutPhase>(() => paymentStep.value ?? formPhase.value);
const saved = ref(false);
const saving = ref(false);
const failed = ref(false);

// Al aprobarse el pago el API cierra la sesión y el carrito vuelve vacío; el resultado sigue
// mostrando la última cotización y el producto para volver a la página con stock actualizado.
const shownQuote = ref<DeliveryQuote | null>(null);
const lastProductId = ref<string | null>(null);
const activeQuote = computed<DeliveryQuote | null>(
  () =>
    shownQuote.value ?? (transaction.value ? fallbackQuoteForTransaction(transaction.value) : null),
);
const activeProductId = computed<string | null>(
  () => lastProductId.value ?? transaction.value?.productId ?? null,
);

watch(cart, fill, { immediate: true });
watch(quote, (next) => (shownQuote.value = next ?? shownQuote.value), { immediate: true });
watch(cart, (next) => (lastProductId.value = next?.lines[0]?.productId ?? lastProductId.value), {
  immediate: true,
});

// Completa solo los campos vacíos: no pisa lo que el comprador ya está escribiendo.
function fill(next: CheckoutCart | null) {
  if (!next) return;
  const stored = contactFromCart(next);
  for (const key of Object.keys(stored) as (keyof typeof stored)[]) {
    contact.value[key] ||= stored[key];
  }
  saved.value = hasContact(next);
  if (formPhase.value === 'contact') formPhase.value = initialPhase(next);
}

function goContact() {
  if (!canLeavePhase(phase.value)) return;
  formPhase.value = 'contact';
  failed.value = false;
}

function goDelivery() {
  if (saved.value && canLeavePhase(phase.value)) formPhase.value = 'delivery';
}

function onPaymentChange(view: PaymentView) {
  void checkout.recordTransaction({
    reference: view.reference,
    status: view.status,
    amountInCents: view.amountInCents,
    productId: activeProductId.value,
  });
}

function onDismissed() {
  void checkout.clearTransaction();
}

// La compra aprobada cierra la sesión y descuenta stock: se rearma el carrito y el catálogo
// vuelve a pedirse para no mostrar existencias viejas.
async function onApproved() {
  catalog.invalidate();
  await checkout.load();
}

async function submit() {
  if (saving.value) return;
  saving.value = true;
  failed.value = false;
  const next = await checkout.saveContact(contact.value);
  saving.value = false;
  failed.value = next === null;
  saved.value = next !== null;
  formPhase.value = next ? 'delivery' : 'contact';
}
</script>

<template>
  <section class="checkout-page">
    <div class="checkout-page__form">
      <Button
        as="router-link"
        :to="{ name: 'cart' }"
        :label="t('cartTitle')"
        text
        icon="pi pi-arrow-left"
      />
      <h1>{{ t('checkoutTitle') }}</h1>

      <p v-if="status === 'idle'" role="status">{{ t('cartLoading') }}</p>
      <p v-else-if="(!cart || cart.lines.length === 0) && !transaction">
        {{ t('checkoutNeedsCart') }}
      </p>

      <template v-else-if="cart && cart.lines.length > 0">
        <ol class="steps">
          <li>
            <button
              type="button"
              class="steps__btn"
              :aria-current="phase === 'contact' ? 'step' : undefined"
              @click="goContact"
            >
              {{ t('stepContact') }}
            </button>
          </li>
          <li>
            <button
              type="button"
              class="steps__btn"
              :aria-current="phase === 'delivery' ? 'step' : undefined"
              :disabled="!saved"
              @click="goDelivery"
            >
              {{ t('stepDelivery') }}
            </button>
          </li>
          <li>
            <span
              class="steps__label"
              :aria-current="phase === 'card' || phase === 'summary' ? 'step' : undefined"
            >
              {{ t('stepPay') }}
            </span>
          </li>
        </ol>

        <ContactForm
          v-if="phase === 'contact'"
          v-model="contact"
          :saving="saving"
          :failed="failed"
          @submit="submit"
        />

        <template v-else>
          <Button
            type="button"
            class="checkout-page__back"
            :label="t('editContact')"
            text
            icon="pi pi-arrow-left"
            :disabled="!canLeavePhase(phase)"
            @click="goContact"
          />
          <DeliveryForm v-show="phase === 'delivery'" @quoted="paymentStep = 'card'" />
        </template>
      </template>
    </div>

    <OrderAside v-if="cart && cart.lines.length" :cart="cart" />
    <PaymentFlow
      v-if="activeQuote"
      v-model:step="paymentStep"
      :quote="activeQuote"
      :product-id="activeProductId"
      :restored-payment="transaction"
      @payment-change="onPaymentChange"
      @dismissed="onDismissed"
      @approved="onApproved"
    />
  </section>
</template>
