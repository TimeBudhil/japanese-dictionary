import { defineConfig } from '@playwright/test'

// Phase acceptance smoke test (D162) against the REAL services on :8080. Run: npm run test:smoke
// Needs the stack up with a full load; see README "Smoke test".
export default defineConfig({
  testDir: './smoke',
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173', browserName: 'chromium' },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
