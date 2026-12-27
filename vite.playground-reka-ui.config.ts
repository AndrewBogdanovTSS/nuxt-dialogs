import { defineConfig } from 'vite-plus'
import config from './vite.playground.config.ts'

// The tests of the playground once more, for the one on `reka-ui`. Hot reload is the same in both.
export default defineConfig({
  test: {
    ...config.test,
    include: ['test/playground/{pages,warnings}.playground.ts'],
    env: { PLAYGROUND: 'playground-reka-ui' }
  }
})
