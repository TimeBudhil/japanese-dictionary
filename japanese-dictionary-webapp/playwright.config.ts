import { defineConfig } from '@playwright/test'

// Quality checks N4.2 (360 px) and N4.3 (throttled 4G). Run: npm run test:e2e
// E2E_PORT picks another port when two runs share a machine.
const port = process.env.E2E_PORT ?? '4173'

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, browserName: 'chromium' },
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
