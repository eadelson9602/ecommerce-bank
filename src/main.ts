import PrimeVue from 'primevue/config';
import { createApp } from 'vue';

import App from './app/App.vue';
import { apiBase } from './app/config';
import { createAppI18n } from './app/i18n';
import { applyLocale, readLocale } from './app/i18n/locale';
import { createAppRouter } from './app/router';
import { createAppStore } from './app/store';
import { primeVueOptions } from './app/theme/primevue';
import './app/styles/main.css';
import './app/styles/shell.css';

const locale = readLocale(document.cookie, navigator.languages);
applyLocale(document, locale);

createApp(App)
  .use(createAppStore({ apiBase, strict: import.meta.env.DEV }))
  .use(createAppRouter())
  .use(createAppI18n(locale))
  .use(PrimeVue, primeVueOptions)
  .mount('#app');
