/**
 * Fails when a commit may not become a release: `node scripts/check-release.ts <sha>`. It has to be on `main`, CI has
 * to have good evidence for it on both systems, and its version has to be a new one.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { evidenceProblems, git, listedSteps } from './evidence.ts'

const SYSTEMS = ['ubuntu-latest', 'windows-latest']
const gh = (...args: string[]): string => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

const sha = git('rev-parse', process.argv[2] ?? 'HEAD')
const { name, version } = JSON.parse(git('show', `${sha}:package.json`)) as { name: string, version: string }
const problems: string[] = []

if (git('merge-base', sha, 'origin/main') !== sha) problems.push('it is not on `main`')
if (version === '0.0.0') problems.push('its version is still 0.0.0')

const published = await fetch(`https://registry.npmjs.org/${name}`)
if (published.ok) {
  const { versions } = await published.json() as { versions: Record<string, unknown> }
  if (version in versions) problems.push(`npm has ${name} ${version} already`)
}
else if (published.status !== 404) throw new Error(`npm answers with ${published.status}`)

// The run of `main` itself: the one of a pull request is about a commit before the merge
const runs = JSON.parse(gh('run', 'list', '--workflow', 'ci.yml', '--branch', 'main', '--event', 'push', '--commit', sha, '--json', 'databaseId,conclusion,url')) as
  { databaseId: number, conclusion: string, url: string }[]
const run = runs.find(({ conclusion }) => conclusion === 'success')
if (!run) problems.push(runs.length > 0 ? `its run of CI on \`main\` is not green: ${runs[0]?.url}` : 'CI has no run on `main` for it')
else {
  const folder = mkdtempSync(join(tmpdir(), 'release-'))
  try {
    for (const system of SYSTEMS) {
      const place = join(folder, system)
      gh('run', 'download', String(run.databaseId), '-n', `evidence-${system}`, '-D', place)
      const bundle = readFileSync(join(place, 'evidence.local.md'), 'utf8')
      problems.push(...evidenceProblems(bundle, sha, listedSteps(sha)).map((problem) => `the evidence of ${system}: ${problem}`))
    }
  }
  finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

if (problems.length > 0) {
  console.error(`No release of ${sha.slice(0, 7)}:\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  process.exitCode = 1
}
else console.log(`${name} ${version} from ${sha.slice(0, 7)} may be released. Evidence: ${run?.url}`)
