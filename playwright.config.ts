import { defineConfig, devices } from '@playwright/test';

// Recorre la tienda desplegada. E2E_BASE_URL apunta a otro entorno (por ejemplo `vite preview`).
const baseURL = process.env.E2E_BASE_URL ?? 'https://d9j4oa0m8uqzt.cloudfront.net';
const iPhoneSE = devices['iPhone SE'];

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    locale: 'es-CO',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'Safari · iPhone SE', use: { ...iPhoneSE } },
    { name: 'Chrome · iPhone SE', use: { ...iPhoneSE, browserName: 'chromium' } },
    {
      name: 'Firefox · 375×667',
      use: { browserName: 'firefox', viewport: { width: 375, height: 667 } },
    },
    { name: 'Chrome · escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'Safari · escritorio', use: { ...devices['Desktop Safari'] } },
  ],
});
