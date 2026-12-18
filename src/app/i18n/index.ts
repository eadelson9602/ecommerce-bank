import { createI18n } from 'vue-i18n';

import { defaultLocale, type AppLocale } from './locale';
import en from './locales/en.json';
import es from './locales/es.json';

export type MessageSchema = typeof es;

export const messages: Record<AppLocale, MessageSchema> = { es, en };

export function createAppI18n(locale: AppLocale) {
  return createI18n<[MessageSchema], AppLocale, false>({
    legacy: false,
    locale,
    fallbackLocale: defaultLocale,
    messages,
  });
}
