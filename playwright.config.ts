import { defineConfig } from '@playwright/test';

const fakeBackend = {
  VITE_SUPABASE_URL: 'https://civic-demo-backend.example',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_browser_test',
};

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  use: {
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'core', testMatch: ['core.spec.ts', 'linked-matrix.spec.ts'], use: { baseURL: 'http://127.0.0.1:4175' } },
    { name: 'report-chat', testMatch: 'report-chat.spec.ts', use: { baseURL: 'http://127.0.0.1:4176' } },
  ],
  webServer: [
    {
      port: 4175,
      command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
      env: { ...fakeBackend, VITE_REPORT_CHAT_ENABLED: 'false' },
    },
    {
      port: 4176,
      command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort',
      env: { ...fakeBackend, VITE_REPORT_CHAT_ENABLED: 'true' },
    },
  ],
});
