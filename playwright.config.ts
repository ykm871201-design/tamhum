import { defineConfig } from '@playwright/test'
export default defineConfig({
  timeout: 75000,
  expect: { timeout: 6000 },
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4196',
    channel: process.platform === 'win32' ? 'msedge' : undefined,
    viewport: { width: 1366, height: 768 },
  },
  webServer: {
    env: { VITE_FIREBASE_CONFIG: 'null' },
    command:
      'npm run build -- --outDir dist-test && npm run preview -- --outDir dist-test --host 127.0.0.1 --port 4196 --strictPort',
    url: 'http://127.0.0.1:4196',
  },
})
