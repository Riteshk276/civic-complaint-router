import { defineConfig } from '@playwright/test';
import repo from '../../../playwright.config';

export default defineConfig({
  testDir: '.',
  testMatch: 'app.spec.ts',
  outputDir: '../../../test-results/ui-check-app',
  timeout: 60_000,
  workers: 1,
  webServer: repo.webServer?.[0],
  use: {
    baseURL: 'http://127.0.0.1:4175',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
