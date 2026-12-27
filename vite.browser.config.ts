import { defineConfig } from 'vite-plus'
import { playwright } from 'vite-plus/test/browser-playwright'

// The tests that need a real browser: transitions, focus and layout. `vite.config.ts` has the others.
export default defineConfig({
  test: {
    include: ['test/browser/**/*.browser.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      screenshotFailures: false
    }
  }
})
