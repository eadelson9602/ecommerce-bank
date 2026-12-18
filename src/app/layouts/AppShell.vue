<script setup lang="ts">
import Button from 'primevue/button';
import SelectButton from 'primevue/selectbutton';
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';

import { appLocales, applyLocale, isAppLocale } from '@/app/i18n/locale';
import { useAppStore } from '@/app/store';
import { useCheckout } from '@/features/checkout';

const { t, locale } = useI18n();
const store = useAppStore();
const modules = Object.keys(store.state).sort().join(' ');
const checkout = useCheckout();
const units = checkout.units;

onMounted(() => void checkout.load());

const locales = appLocales.map((code) => ({ label: code.toUpperCase(), value: code }));

function choose(code: string) {
  if (!isAppLocale(code)) return;
  locale.value = code;
  applyLocale(document, code);
}
</script>

<template>
  <div class="shell flex min-h-dvh flex-col" :data-modules="modules">
    <header class="shell__bar">
      <RouterLink class="shell__name" to="/">{{ t('appName') }}</RouterLink>
      <nav class="shell__nav" :aria-label="t('shop')">
        <RouterLink to="/">{{ t('shop') }}</RouterLink>
        <RouterLink
          :to="{ name: 'catalog', hash: '#collection' }"
          active-class=""
          exact-active-class=""
        >
          {{ t('heroTitle') }}
        </RouterLink>
      </nav>
      <div class="shell__tools">
        <SelectButton
          :model-value="locale"
          :options="locales"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          :aria-label="t('language')"
          @update:model-value="choose"
        />
        <Button
          as="router-link"
          :to="{ name: 'cart' }"
          :label="t('cartPill')"
          :badge="String(units)"
          badge-severity="danger"
          rounded
          :aria-label="t('cartLink', { count: units })"
        />
      </div>
    </header>
    <main class="shell__main">
      <slot />
    </main>
    <footer class="shell__foot">
      <div class="shell__foot-grid">
        <nav class="shell__foot-nav" :aria-label="t('shop')">
          <p class="eyebrow">{{ t('shop') }}</p>
          <RouterLink to="/">{{ t('catalogTitle') }}</RouterLink>
          <RouterLink :to="{ name: 'cart' }">{{ t('cartTitle') }}</RouterLink>
        </nav>
        <div>
          <p class="eyebrow">{{ t('shipping') }}</p>
          <p>{{ t('footerShipping') }}</p>
          <p>{{ t('footerPay') }}</p>
        </div>
      </div>
      <p class="shell__wordmark">{{ t('appName') }}</p>
      <p class="shell__credit">{{ t('designCredit') }}</p>
    </footer>
  </div>
</template>
