<script setup lang="ts">
import Button from 'primevue/button';
import SelectButton from 'primevue/selectbutton';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

import { useCheckout } from '@/features/checkout';
import { formatCop } from '@/shared/presentation/format-cop';

import {
  isSoldOut,
  quantityOptions,
  stockMessageKey,
  type CatalogProduct,
} from '../../domain/product';
import ProductPhoto from '../components/ProductPhoto.vue';
import { useCatalog } from '../composables/use-catalog';
import { useImagePreload } from '../composables/use-image-preload';
import type { ProductView } from '../store/catalog.store';
import '../styles/catalog.css';

const props = defineProps<{ id: string }>();

const { t, locale } = useI18n();
const catalog = useCatalog();
const checkout = useCheckout();
const router = useRouter();
const view = ref<'loading' | ProductView['status']>('loading');
const product = ref<CatalogProduct | null>(null);
const price = computed(() =>
  product.value ? formatCop(product.value.priceInCents, locale.value) : '',
);
const quantity = ref(1);
const adding = ref(false);
const quantities = computed(() => quantityOptions(product.value?.availableUnits ?? 0));
const cartStatus = checkout.status;

async function addAndGo(routeName: 'cart' | 'checkout') {
  if (!product.value || adding.value) return;
  adding.value = true;
  const cart = await checkout.add({ productId: product.value.id, quantity: quantity.value });
  adding.value = false;
  if (cart) await router.push({ name: routeName });
}

useImagePreload(() => product.value?.image);

watch(() => props.id, loadProduct, { immediate: true });

async function loadProduct() {
  view.value = 'loading';
  product.value = null;
  quantity.value = 1;
  const result = await catalog.product(props.id);
  view.value = result.status;
  product.value = result.status === 'ready' ? result.product : null;
}

function stock(item: CatalogProduct): string {
  return t(stockMessageKey(item.availableUnits), { count: item.availableUnits });
}
</script>

<template>
  <article class="product-page" :aria-busy="view === 'loading'">
    <nav class="product-page__nav" aria-label="breadcrumb">
      <Button as="router-link" to="/" :label="t('backToCatalog')" text icon="pi pi-arrow-left" />
    </nav>

    <p
      v-if="view === 'loading'"
      class="product-page__status product-page__status--info"
      role="status"
    >
      {{ t('catalogLoading') }}
    </p>
    <p
      v-else-if="view === 'error'"
      class="product-page__status product-page__status--error"
      role="alert"
    >
      {{ t('catalogError') }}
    </p>
    <p
      v-else-if="view === 'missing' || !product"
      class="product-page__status product-page__status--error"
      role="alert"
    >
      {{ t('productMissing') }}
    </p>

    <div v-else class="product-page__stage">
      <div class="product-page__media">
        <ProductPhoto :image="product.image" :alt="product.name" :priority="true" />
      </div>

      <div class="product-page__buy">
        <header class="product-page__header">
          <h1>{{ product.name }}</h1>
          <div class="product-page__pricing">
            <p class="product-page__price">{{ price }}</p>
            <p class="product-page__tax">{{ t('taxNote') }}</p>
          </div>
          <p
            class="product-page__stock"
            :class="{ 'product-page__stock--empty': isSoldOut(product) }"
          >
            {{ stock(product) }}
          </p>
        </header>

        <p class="product-page__desc">{{ product.description }}</p>

        <form class="cart-form product-page__cart" @submit.prevent="addAndGo('checkout')">
          <div class="product-page__qty">
            <span id="qty-label" class="product-page__qty-label">{{ t('quantity') }}</span>
            <SelectButton
              v-model="quantity"
              class="qty-picks"
              :options="quantities"
              option-label="label"
              option-value="value"
              option-disabled="disabled"
              :allow-empty="false"
              aria-labelledby="qty-label"
            />
          </div>
          <div class="product-page__actions">
            <Button
              type="submit"
              :label="t('payWithCard')"
              icon="pi pi-credit-card"
              :loading="adding"
              :disabled="adding || isSoldOut(product)"
            />
            <Button
              type="button"
              outlined
              :label="t('addToCart')"
              :disabled="adding || isSoldOut(product)"
              @click="addAndGo('cart')"
            />
          </div>
          <p
            v-if="cartStatus === 'error'"
            class="product-page__status product-page__status--error"
            role="alert"
          >
            {{ t('cartError') }}
          </p>
        </form>
      </div>
    </div>
  </article>
</template>
