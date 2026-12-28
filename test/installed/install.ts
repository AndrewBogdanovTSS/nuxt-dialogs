/** Installs an app of `test/fixtures` outside of this repository, with the packed package in place of the link. */
import { exec, execFile } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const run = promisify(exec)

/** Not in the repository: from there, Node would also find what the package does not bring along. */
const outside = mkdtempSync(join(process.env.RUNNER_TEMP ?? tmpdir(), 'vue-hoverboard-'))
export const cleanUp = () => rmSync(outside, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })

/** The file that npm would get. */
export const pack = async () => {
  await run(`pnpm pack --pack-destination "${outside}"`, { cwd: repository })
  const file = readdirSync(outside).find((name) => name.endsWith('.tgz'))
  if (!file) throw new Error('pnpm packed nothing')
  return file
}

/**
 * `pnpm deploy` installs an app with the versions of our lockfile, from the packages that this machine already has. It
 * packs `vue-hoverboard` itself. The packed file then takes that place, so that nothing else can be in there.
 */
export const install = async (app: string, packed: string) => {
  const root = join(outside, app)
  // The versions come from our lockfile, and the install of the repository has checked their age. To check it again,
  // `pnpm` would have to ask the registry.
  const options = '--config.inject-workspace-packages=true --config.minimum-release-age=0 --offline'
  await run(`pnpm ${options} --filter ${app} deploy "${root}"`, { cwd: repository })
  // `pnpm deploy` takes along what this repository has built, with paths that lead back here
  await Promise.all(['.nuxt', '.output', 'dist'].map((folder) => rm(join(root, folder), { recursive: true, force: true })))
  const place = realpathSync(join(root, 'node_modules/vue-hoverboard'))
  if (!place.startsWith(realpathSync(root))) throw new Error(`${app} has a link to ${place}`)
  await rm(place, { recursive: true })
  await mkdir(place)
  await promisify(execFile)('tar', ['-xzf', packed, '-C', app + place.slice(realpathSync(root).length).replaceAll('\\', '/'), '--strip-components=1'], { cwd: outside })
  return {
    root,
    /** Runs a program of the app. `file` is its script, because a `.cmd` does not start without a shell. */
    start: async (file: string, ...args: string[]) => {
      try {
        await promisify(execFile)(process.execPath, [join(root, 'node_modules', file), ...args], { cwd: root })
      }
      catch (error) {
        // `tsc` writes its errors here, and the message has only the other stream
        throw new Error(`${file} has failed in ${app}:\n${(error as { stdout?: string }).stdout}`, { cause: error })
      }
    },
    has: (name: string) => existsSync(join(root, 'node_modules', name)) || readdirSync(join(root, 'node_modules/.pnpm')).some((entry) => entry.startsWith(`${name.replace('/', '+')}@`))
  }
}
