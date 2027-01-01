import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  forbidOnly: !!process.env.CI,
  use: { ...devices['Pixel 7'], channel: 'chrome', baseURL: `http://localhost:${PORT}`, screenshot: 'only-on-failure', actionTimeout: 5_000 },
  webServer: { command: `npm run preview -- --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: !process.env.CI },
})
