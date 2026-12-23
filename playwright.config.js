import { defineConfig } from '@playwright/test'
const port = Number(process.env.TEST_PORT || 48313)
const baseURL = 'http://127.0.0.1:' + port
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  workers: 3,
  webServer: { command: 'npm run dev', env: { PORT: String(port) }, url: baseURL },
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    ...['chromium', 'firefox', 'webkit'].map((browserName) => ({
      name: browserName,
      use: { browserName },
      testIgnore: ['**/accessibility/**', '**/visual/**'],
    })),
    ...[1280, 320].map((width) => ({
      name: 'axe-' + width,
      use: { viewport: { width, height: 800 } },
      testMatch: '**/accessibility/*.spec.js',
    })),
  ],
})
