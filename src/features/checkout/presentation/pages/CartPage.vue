<script setup lang="ts">
import Button from 'primevue/button';
import { useI18n } from 'vue-i18n';

import { ProductPhoto } from '@/features/catalog';
import { formatCop } from '@/shared/presentation/format-cop';

import { MAX_UNITS, MIN_UNITS, lineTotalInCents, type CheckoutLine } from '../../domain/cart';
import { useCheckout } from '../composables/use-checkout';
import '../styles/cart.css';

const { t, locale } = useI18n();
const checkout = useCheckout();
const { cart, lines, status } = checkout;

function money(cents: number): string {
  return formatCop(cents, locale.value);
}

function change(line: CheckoutLine, quantity: number) {
  void checkout.setQuantity({ productId: line.productId, quantity });
}

function remove(line: CheckoutLine) {
  void checkout.remove(line.productId);
}
</script>

<template>
  <section class="cart-page">
    <header class="cart-page__head">
      <h1>{{ t('cartTitle') }}</h1>
      <p v-if="lines.length > 0" class="cart-page__count">{{ lines.length }}</p>
    </header>

    <p v-if="status === 'error'" class="cart-page__status cart-page__status--error" role="alert">
      {{ t('cartError') }}
    </p>

    <p v-else-if="status === 'idle'" class="cart-page__status" role="status">
      {{ t('cartLoading') }}
    </p>

    <div v-else-if="lines.length === 0" class="cart-page__empty" role="status">
      <p>{{ t('cartEmpty') }}</p>
      <Button as="router-link" to="/" :label="t('backToCatalog')" text icon="pi pi-arrow-left" />
    </div>

    <template v-else>
      <ul class="cart">
        <li v-for="line in lines" :key="line.productId" class="cart__line">
          <RouterLink
            :to="{ name: 'product', params: { id: line.productId } }"
            class="cart__photo"
            :aria-label="line.name"
          >
            <ProductPhoto :image="line.image" :alt="line.name" :priority="false" />
          </RouterLink>
          <div class="cart__body">
            <div class="cart__meta">
              <RouterLink
                class="cart__name"
                :to="{ name: 'product', params: { id: line.productId } }"
              >
                {{ line.name }}
              </RouterLink>
              <p class="cart__price">{{ money(lineTotalInCents(line)) }}</p>
            </div>
            <div class="cart__qty" role="group" :aria-label="t('quantity')">
              <Button
                type="button"
                icon="pi pi-minus"
                rounded
                outlined
                severity="secondary"
                :aria-label="t('quantityLess')"
                :disabled="line.quantity <= MIN_UNITS"
                @click="change(line, line.quantity - 1)"
              />
              <span class="cart__qty-value">{{ line.quantity }}</span>
              <Button
                type="button"
                icon="pi pi-plus"
                rounded
                outlined
                severity="secondary"
                :aria-label="t('quantityMore')"
                :disabled="line.quantity >= MAX_UNITS"
                @click="change(line, line.quantity + 1)"
              />
              <Button
                type="button"
                class="cart__remove"
                :label="t('remove')"
                text
                severity="danger"
                @click="remove(line)"
              />
            </div>
          </div>
        </li>
      </ul>

      <aside v-if="cart" class="cart-page__summary" :aria-label="t('subtotal')">
        <div class="cart-page__summary-row">
          <span class="cart-page__summary-label">{{ t('subtotal') }}</span>
          <span class="cart-page__summary-value">{{ money(cart.productSubtotalInCents) }}</span>
        </div>
        <Button as="router-link" :to="{ name: 'checkout' }" :label="t('continueCheckout')" />
      </aside>
    </template>
  </section>
</template>
