import { describe, expect, it } from '@jest/globals';

import { primeVueOptions } from './primevue';

describe('primeVueOptions', () => {
  it('usa el preset Atelier sin modo oscuro y con la capa primevue', () => {
    const theme = primeVueOptions.theme as {
      preset: { semantic: { primary: Record<string, string> } };
      options: { darkModeSelector: boolean; cssLayer: { name: string; order: string } };
    };

    expect(theme.preset.semantic.primary['500']).toBe('#1a1816');
    expect(theme.options.darkModeSelector).toBe(false);
    expect(theme.options.cssLayer).toEqual({ name: 'primevue', order: 'theme, base, primevue' });
  });
});
