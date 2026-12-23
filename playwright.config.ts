import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:4175',
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    port: 4175,
    command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
    env: {
      VITE_SUPABASE_URL: 'https://civic-demo-backend.example',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_browser_test',
    },
  },
});
