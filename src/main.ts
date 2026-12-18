import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import PrimeVue from 'primevue/config';
import { createApp } from 'vue';

import App from './app/App.vue';
import { apiBase } from './app/config';
import { createAppI18n } from './app/i18n';
import { applyLocale, readLocale } from './app/i18n/locale';
import { createAppRouter } from './app/router';
import { createAppStore } from './app/store';
import { primeVueOptions } from './app/theme/primevue';
import {
  CARD_TOKENIZER,
  ORDER_TRACKER,
  createHttpCardTokenizer,
  createHttpOrderTracker,
  createHttpPaymentGateway,
  PAYMENT_GATEWAY,
} from './features/payments';
import './app/styles/main.css';
import './app/styles/shell.css';

const locale = readLocale(document.cookie, navigator.languages);
applyLocale(document, locale);

createApp(App)
  .use(createAppStore({ apiBase, strict: import.meta.env.DEV }))
  .use(createAppRouter())
  .use(createAppI18n(locale))
  .use(PrimeVue, primeVueOptions)
  .provide(CARD_TOKENIZER, createHttpCardTokenizer(apiBase))
  .provide(PAYMENT_GATEWAY, createHttpPaymentGateway(apiBase))
  .provide(ORDER_TRACKER, createHttpOrderTracker(apiBase))
  .mount('#app');
