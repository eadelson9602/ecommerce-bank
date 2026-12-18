<script setup lang="ts">
import Button from 'primevue/button';
import { useI18n } from 'vue-i18n';

import { ProductPhoto } from '@/features/catalog';
import { formatCop } from '@/shared/presentation/format-cop';

import { lineTotalInCents, unitCount, type CheckoutCart } from '../../domain/cart';

defineProps<{ cart: CheckoutCart }>();

const { t, locale } = useI18n();

function money(cents: number): string {
  return formatCop(cents, locale.value);
}
</script>

<template>
  <aside class="order">
    <header class="order__head">
      <h2>{{ t('orderTitle') }}</h2>
      <span class="order__count">{{ unitCount(cart) }}</span>
    </header>
    <ul v-if="cart.lines.length" class="cart">
      <li v-for="line in cart.lines" :key="line.productId" class="cart__line">
        <ProductPhoto class="cart__photo" :image="line.image" :alt="line.name" :priority="false" />
        <div class="cart__body">
          <p class="cart__name">{{ line.name }}</p>
          <p>({{ line.quantity }}) {{ money(lineTotalInCents(line)) }}</p>
        </div>
      </li>
    </ul>
    <p class="order__subtotal">{{ t('subtotal') }} {{ money(cart.productSubtotalInCents) }}</p>
    <Button
      v-if="cart.lines.length"
      as="router-link"
      :to="{ name: 'cart' }"
      :label="t('editCart')"
      text
    />
  </aside>
</template>
