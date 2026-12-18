import { describe, expect, it } from '@jest/globals';

import { applyLocale, isAppLocale, readLocale } from './locale';

describe('locale', () => {
  it('prefiere el idioma guardado en la cookie', () => {
    expect(readLocale('theme=dark; locale=en', ['es-CO'])).toBe('en');
  });

  it('usa el idioma del navegador si la cookie no trae uno válido', () => {
    expect(readLocale('locale=fr', ['fr-FR', 'en-US'])).toBe('en');
    expect(readLocale('', ['EN'])).toBe('en');
  });

  it('cae en español cuando nada coincide', () => {
    expect(readLocale('')).toBe('es');
    expect(readLocale('', ['de-DE'])).toBe('es');
  });

  it('reconoce solo los idiomas soportados', () => {
    expect(isAppLocale('es')).toBe(true);
    expect(isAppLocale('pt')).toBe(false);
    expect(isAppLocale(undefined)).toBe(false);
  });

  it('guarda la elección en la cookie y en el atributo lang', () => {
    const target = { cookie: '', documentElement: { lang: 'es' } };

    applyLocale(target, 'en');

    expect(target.cookie).toBe('locale=en; Path=/; Max-Age=31536000; SameSite=Lax');
    expect(target.documentElement.lang).toBe('en');
  });
});
