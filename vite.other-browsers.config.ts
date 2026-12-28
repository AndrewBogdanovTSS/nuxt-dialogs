import { defineConfig } from 'vite-plus'
import { playwright } from 'vite-plus/test/browser-playwright'
import chromium from './vite.browser.config.ts'

// The tests of `vite.browser.config.ts` in the engines of Firefox and Safari. They need more time to start.
export default defineConfig({
  ...chromium,
  test: {
    ...chromium.test,
    browser: {
      ...chromium.test?.browser,
      enabled: true,
      provider: playwright(),
      instances: [{ browser: 'firefox' }, { browser: 'webkit' }]
    }
  }
})
