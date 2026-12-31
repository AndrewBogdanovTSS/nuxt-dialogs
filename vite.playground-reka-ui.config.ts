import process from 'node:process'
import { defineConfig } from 'vite-plus'
import config from './vite.playground.config.ts'

// Both the build before the tests and the tests read it
process.env.PLAYGROUND = 'reka-ui'

// The tests of the playground once more, for the one on `reka-ui`. Hot reload is the same in both.
export default defineConfig({
  test: { ...config.test, include: ['test/playground/{pages,features,focus,engines,warnings,widgets,toast,architecture}.playground.ts'] }
})
