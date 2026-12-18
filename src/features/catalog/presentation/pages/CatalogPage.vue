<script setup lang="ts">
import Button from 'primevue/button';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatCop } from '@/shared/presentation/format-cop';

import {
  filterProducts,
  isSoldOut,
  stockMessageKey,
  type CatalogProduct,
} from '../../domain/product';
import ProductPhoto from '../components/ProductPhoto.vue';
import { useCatalog } from '../composables/use-catalog';
import { useImagePreload } from '../composables/use-image-preload';
import '../styles/catalog.css';

const { t, locale } = useI18n();
const catalog = useCatalog();
const products = catalog.products;
const status = catalog.status;
const query = ref('');
const visible = computed(() => filterProducts(products.value, query.value));
const featured = computed(() => products.value.slice(0, 2));

useImagePreload(() => (status.value === 'ready' ? products.value[0]?.image : null));

onMounted(() => {
  void catalog.load();
});

function price(product: CatalogProduct): string {
  return formatCop(product.priceInCents, locale.value);
}

function stock(product: CatalogProduct): string {
  return t(stockMessageKey(product.availableUnits), { count: product.availableUnits });
}
</script>

<template>
  <section class="catalog-page" :aria-busy="status === 'loading' || status === 'idle'">
    <header class="hero">
      <div class="hero__copy">
        <p class="eyebrow">{{ t('announcement') }}</p>
        <h1>{{ t('heroTitle') }}</h1>
        <p>{{ t('tagline') }}</p>
        <Button as="a" href="#collection" :label="t('heroCta')" />
      </div>
      <div v-if="featured.length" class="hero__photos">
        <RouterLink
          v-for="product in featured"
          :key="product.id"
          :to="{ name: 'product', params: { id: product.id } }"
        >
          <ProductPhoto :image="product.image" :alt="product.name" :priority="true" />
        </RouterLink>
      </div>
    </header>
    <p v-if="status === 'error'" class="catalog-page__notice" role="alert">
      {{ t('catalogError') }}
    </p>
    <p v-else-if="status === 'ready' && products.length === 0" class="catalog-page__notice">
      {{ t('catalogEmpty') }}
    </p>
    <div v-else-if="status === 'ready'" id="collection" class="collection">
      <IconField class="search">
        <InputIcon class="pi pi-search" />
        <InputText
          v-model="query"
          type="search"
          :aria-label="t('search')"
          :placeholder="t('search')"
          fluid
        />
      </IconField>
      <p v-if="visible.length === 0" class="catalog-page__notice">
        {{ t('catalogEmpty') }}
      </p>
      <ul v-else class="catalog">
        <li v-for="(product, index) in visible" :key="product.id">
          <RouterLink class="product-card" :to="{ name: 'product', params: { id: product.id } }">
            <span class="product-card__media">
              <ProductPhoto :image="product.image" :alt="product.name" :priority="index === 0" />
              <span v-if="isSoldOut(product)" class="product-card__badge">{{
                t('stockEmpty')
              }}</span>
            </span>
            <span class="product-card__meta">
              <h2>{{ product.name }}</h2>
              <span class="product-card__price">{{ price(product) }}</span>
            </span>
            <span :class="isSoldOut(product) ? 'stock stock--empty' : 'stock'">
              {{ stock(product) }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>
    <p v-else class="catalog-page__notice" role="status">{{ t('catalogLoading') }}</p>
  </section>
</template>
