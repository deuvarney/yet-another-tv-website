import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const BASE = '/yet-another-tv-website'

// Browser tests run against the built site (run `yarn build` first), in demo mode with a made-up snapshot
// (e2e/support/snapshot.ts), so they need no API key and no network.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}${BASE}/`,
    // The site's service worker would answer requests before the tests' stand-ins could; only offline.spec.ts lets it run
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node e2e/support/pagesServer.mjs',
    url: `http://127.0.0.1:${PORT}${BASE}/`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT), BASE_PATH: BASE },
  },
})
