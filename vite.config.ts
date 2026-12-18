import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const apiProxy = {
  target: process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3001',
  changeOrigin: true,
};

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  define: {
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
    __INTLIFY_PROD_DEVTOOLS__: false,
  },
  server: {
    port: 3000,
    proxy: {
      '/api': apiProxy,
      '/media': apiProxy,
    },
  },
  preview: {
    port: 3000,
  },
});
