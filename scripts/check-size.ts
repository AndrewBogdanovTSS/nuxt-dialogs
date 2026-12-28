/**
 * Fails when the package adds more to an app than the limit, in bytes: `node scripts/check-size.ts 9999`. It measures
 * what a browser downloads for the whole entry, minified and with gzip. Vue is not part of that. It fails too when a
 * warning for developers is in there.
 */
import process from 'node:process'
import { gzipSync } from 'node:zlib'
import { build } from 'vite-plus'

const limit = Number(process.argv[2])
if (!Number.isInteger(limit) || limit <= 0) throw new Error('Give the limit in bytes')

const result = await build({
  configFile: false,
  logLevel: 'error',
  // As in the build of an app: without what only development needs
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    minify: true,
    // Not `lib`: that keeps the line breaks, and an app has none of them
    modulePreload: false,
    rollupOptions: { input: 'dist/index.mjs', external: ['vue'], preserveEntrySignatures: 'strict' }
  }
})
const chunks = [result].flat().flatMap((part) => 'output' in part ? part.output : [])
const code = chunks.map((chunk) => 'code' in chunk ? chunk.code : '').join('')
if (code.length === 0) throw new Error('The build gave no code')

if (code.includes('[vue-hoverboard]')) {
  console.error("A warning is in the code for users. Put it behind `process.env.NODE_ENV !== 'production'`.")
  process.exitCode = 1
}

const size = gzipSync(code, { level: 9 }).length
console.log(`${size} of ${limit} bytes, ${code.length} before gzip`)
if (size > limit) {
  console.error(`The package has ${size - limit} bytes too many. Make it smaller, or ask the owner for a higher limit.`)
  process.exitCode = 1
}
