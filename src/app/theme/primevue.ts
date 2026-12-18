import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import type { PrimeVueConfiguration } from 'primevue/config';

export const Atelier = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f6f3ee',
      100: '#e7e2da',
      200: '#cfc8bd',
      300: '#a39b91',
      400: '#6f675f',
      500: '#1a1816',
      600: '#141210',
      700: '#0e0d0b',
      800: '#0a0908',
      900: '#050504',
      950: '#000000',
    },
  },
});

export const primeVueOptions: PrimeVueConfiguration = {
  theme: {
    preset: Atelier,
    options: {
      darkModeSelector: false,
      cssLayer: {
        name: 'primevue',
        order: 'theme, base, primevue',
      },
    },
  },
};
