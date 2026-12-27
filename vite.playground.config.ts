import { defineConfig } from 'vite-plus'

// The static build of the playground in Chromium. In CI only: it builds a whole app.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/playground/**/*.playground.ts'],
    globalSetup: ['test/playground/build.ts'],
    testTimeout: 15_000,
    hookTimeout: 120_000
  }
})
