import { describe, expect, it } from '@jest/globals';

import { createAppI18n, messages } from './index';

describe('createAppI18n', () => {
  it('traduce con el idioma inicial y vuelve al español si falta una clave', () => {
    const i18n = createAppI18n('en');

    expect(i18n.global.locale.value).toBe('en');
    expect(i18n.global.t('language')).toBe('Language');
    expect(i18n.global.fallbackLocale.value).toBe('es');
  });

  it('mantiene las mismas claves en español e inglés', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.es).sort());
  });
});
