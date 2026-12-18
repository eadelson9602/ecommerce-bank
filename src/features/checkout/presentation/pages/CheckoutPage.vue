<script setup lang="ts">
import Button from 'primevue/button';
import Message from 'primevue/message';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import type { CheckoutCart } from '../../domain/cart';
import {
  canLeavePhase,
  contactFromCart,
  emptyContact,
  hasContact,
  initialPhase,
  type CheckoutPhase,
} from '../../domain/contact';
import ContactForm from '../components/ContactForm.vue';
import OrderAside from '../components/OrderAside.vue';
import { useCheckout } from '../composables/use-checkout';
import '../styles/cart.css';
import '../styles/checkout.css';

const { t } = useI18n();
const checkout = useCheckout();
const { cart, status } = checkout;
const contact = ref(emptyContact());
const phase = ref<CheckoutPhase>('contact');
const saved = ref(false);
const saving = ref(false);
const failed = ref(false);

watch(cart, fill, { immediate: true });

// Completa solo los campos vacíos: no pisa lo que el comprador ya está escribiendo.
function fill(next: CheckoutCart | null) {
  if (!next) return;
  const stored = contactFromCart(next);
  for (const key of Object.keys(stored) as (keyof typeof stored)[]) {
    contact.value[key] ||= stored[key];
  }
  saved.value = hasContact(next);
  if (phase.value === 'contact') phase.value = initialPhase(next);
}

function goContact() {
  if (!canLeavePhase(phase.value)) return;
  phase.value = 'contact';
  failed.value = false;
}

function goDelivery() {
  if (saved.value && canLeavePhase(phase.value)) phase.value = 'delivery';
}

async function submit() {
  if (saving.value) return;
  saving.value = true;
  failed.value = false;
  const next = await checkout.saveContact(contact.value);
  saving.value = false;
  failed.value = next === null;
  saved.value = next !== null;
  phase.value = next ? 'delivery' : 'contact';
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
      <p v-else-if="!cart || cart.lines.length === 0">{{ t('checkoutNeedsCart') }}</p>

      <template v-else>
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
          <Message severity="success" :closable="false">
            {{ t('checkoutSaved', { email: cart.guestEmail }) }}
          </Message>
        </template>
      </template>
    </div>

    <OrderAside v-if="cart && cart.lines.length" :cart="cart" />
  </section>
</template>
