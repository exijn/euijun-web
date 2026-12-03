import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: ['webkit-mobile.spec.ts'],
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4175', browserName: 'webkit', hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } },
  webServer: { command: 'node tests/fixture-server.ts', url: 'http://localhost:4175', reuseExistingServer: false },
})
