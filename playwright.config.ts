import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:5174/'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 65_000,
  workers: 1,
  reporter: 'list',
  use: { baseURL: url, viewport: { width: 1280, height: 720 }, trace: process.env.NOISE_DEBT_TRACE ? 'retain-on-failure' : 'off' },
  webServer: process.env.NOISE_DEBT_PREVIEW
    ? { command: 'npm run start:rooms', url, reuseExistingServer: true, timeout: 25_000 }
    : [
    { command: 'npm run rooms', url: 'http://127.0.0.1:3001/api/health', reuseExistingServer: true, timeout: 25_000 },
    { command: 'npm run dev', url, reuseExistingServer: true, timeout: 25_000 },
  ],
})
