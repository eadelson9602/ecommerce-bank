<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { appLocales, applyLocale, type AppLocale } from '@/app/i18n/locale';
import { useAppStore } from '@/app/store';

const { t, locale } = useI18n();
const store = useAppStore();
const modules = Object.keys(store.state).sort().join(' ');

function choose(code: AppLocale) {
  locale.value = code;
  applyLocale(document, code);
}
</script>

<template>
  <div class="shell" :data-modules="modules">
    <header class="shell__bar">
      <p class="shell__name">{{ t('appName') }}</p>
      <nav class="shell__languages" :aria-label="t('language')">
        <button
          v-for="code in appLocales"
          :key="code"
          type="button"
          :aria-pressed="locale === code"
          @click="choose(code)"
        >
          {{ code.toUpperCase() }}
        </button>
      </nav>
    </header>
    <main class="shell__main">
      <slot />
    </main>
  </div>
</template>
