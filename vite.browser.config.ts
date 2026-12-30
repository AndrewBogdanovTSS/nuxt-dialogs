import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite-plus'
import { playwright } from 'vite-plus/test/browser-playwright'

// The tests that need a real browser: transitions, focus and layout. `vite.config.ts` has the others.
export default defineConfig({
  // As in a Nuxt app. Vue warns when nobody has decided them.
  define: {
    __VUE_OPTIONS_API__: true,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false
  },
  // For a file that people copy from the documentation: it imports the package by its name
  resolve: {
    alias: { 'vue-hoverboard': fileURLToPath(new URL('src/index.ts', import.meta.url)) }
  },
  // Vite would find these only while a test runs, and then reload the page in the middle of it
  optimizeDeps: {
    include: ['vue', 'vue/server-renderer', 'reka-ui', 'vite-plus/test/browser/context']
  },
  test: {
    include: ['test/browser/**/*.browser.ts'],
    // A test that waits for something that never comes fails soon. The default is 15 s in a browser.
    testTimeout: 5000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      screenshotFailures: false
    }
  }
})
