export const appLocales = ['es', 'en'] as const;
export type AppLocale = (typeof appLocales)[number];

export const defaultLocale: AppLocale = 'es';
export const localeCookieName = 'locale';

const oneYearInSeconds = 60 * 60 * 24 * 365;

export interface LocaleTarget {
  cookie: string;
  documentElement: { lang: string };
}

export function isAppLocale(value: string | undefined): value is AppLocale {
  return appLocales.includes(value as AppLocale);
}

export function readLocale(cookie: string, browserLanguages: readonly string[] = []): AppLocale {
  const saved = cookieValue(cookie, localeCookieName);
  if (isAppLocale(saved)) return saved;
  const browser = browserLanguages
    .map((language) => language.toLowerCase().split('-')[0])
    .find(isAppLocale);
  return browser ?? defaultLocale;
}

export function applyLocale(target: LocaleTarget, locale: AppLocale): void {
  target.cookie = `${localeCookieName}=${locale}; Path=/; Max-Age=${oneYearInSeconds}; SameSite=Lax`;
  target.documentElement.lang = locale;
}

function cookieValue(cookie: string, name: string): string | undefined {
  const entry = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return entry?.slice(name.length + 1);
}
