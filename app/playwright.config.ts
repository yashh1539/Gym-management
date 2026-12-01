import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'off',
  },
  webServer: {
    command: 'npm run preview -- --port 5173 --host 127.0.0.1',
    port: 5173,
    reuseExistingServer: true,
    timeout: 15000,
  },
  projects: [
    {
      name: 'Small Android (320x568)',
      use: { viewport: { width: 320, height: 568 } },
    },
    {
      name: 'Common Android (360x800)',
      use: { viewport: { width: 360, height: 800 } },
    },
    {
      name: 'iPhone SE (375x667)',
      use: { viewport: { width: 375, height: 667 } },
    },
    {
      name: 'iPhone 14/15 (390x844)',
      use: { viewport: { width: 390, height: 844 } },
    },
    {
      name: 'Desktop (1280x800)',
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
});
