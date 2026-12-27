/** The list of evidence steps, and what counts as good evidence for a commit. */
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { findArtifactBlocks, readKeptRuns } from 'evidence-layer'

export interface Step { name: string, command: string, on?: 'ci', timeoutMs?: number, [option: string]: unknown }

/** What evidence-layer gives a step that sets no `timeoutMs`. */
const DEFAULT_TIMEOUT_MS = 300_000

export const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

/** The package scripts that a command runs, also through one another. */
const scriptsBehind = (command: string, scripts: Record<string, string>, found: Record<string, string> = {}) => {
  for (const [, name = ''] of command.matchAll(/\bpnpm\s+(?:-\S+\s+)*(?:run\s+)?([\w:.-]+)/g)) {
    const text = scripts[name]
    if (text === undefined || name in found) continue
    found[name] = text
    scriptsBehind(text, scripts, found)
  }
  return found
}

/** Adds the text of the scripts behind each step. `pnpm lint` alone does not say what runs. */
export const withScripts = (steps: Step[], scripts: Record<string, string>): Step[] =>
  steps.map((step) => ({ ...step, script: scriptsBehind(step.command, scripts) }))

/** The steps the commit itself lists, with their scripts, or none when it has no list yet. */
export const listedSteps = (sha: string): Step[] => {
  if (git('ls-tree', '--name-only', sha, 'package.json') === '') return []
  const { scripts = {}, evidenceLayer } = JSON.parse(git('show', `${sha}:package.json`)) as {
    scripts?: Record<string, string>
    evidenceLayer?: { steps?: Step[] }
  }
  return withScripts(evidenceLayer?.steps ?? [], scripts)
}

/**
 * What a change takes away from the list and from the scripts behind it. A new step, a lower time
 * limit, another `why` and a step that the hook now runs too are fine. Any other change can weaken a
 * step, so it counts.
 */
export const weakenings = (before: Step[], after: Step[]): string[] =>
  before.flatMap((step) => {
    const now = after.find(({ name }) => name === step.name)
    if (!now) return [`the step \`${step.name}\` is gone`]

    const { timeoutMs = DEFAULT_TIMEOUT_MS } = step
    const { timeoutMs: limit = DEFAULT_TIMEOUT_MS } = now
    const options = Object.keys({ ...step, ...now }).filter((option) => !['why', 'timeoutMs', 'on'].includes(option))
    return [
      ...options
        .filter((option) => JSON.stringify(step[option]) !== JSON.stringify(now[option]))
        .map((option) => `the step \`${step.name}\` has another \`${option}\``),
      ...(limit > timeoutMs ? [`the step \`${step.name}\` has a higher time limit`] : []),
      ...(now.on === 'ci' && step.on !== 'ci' ? [`the hook no longer runs the step \`${step.name}\``] : [])
    ]
  })

/** Why the bundle is not good evidence for the commit. Empty when it is. */
export const evidenceProblems = (bundle: string, sha: string, steps: Step[]): string[] => {
  const head = /^- Head: `([0-9a-f]{40})`$/m.exec(bundle)?.[1]
  if (head !== sha) return [`it is about ${head?.slice(0, 7) ?? 'no commit'}, not ${sha.slice(0, 7)}`]

  const blocks = findArtifactBlocks(bundle.split(/\r?\n/))
  const uncommitted = blocks.some(({ command, output }) =>
    command.startsWith('git status --porcelain') && output.trim() !== '')

  return [
    ...(uncommitted ? ['it was gathered with changes that are not committed'] : []),
    ...steps.flatMap(({ name, command }) => {
      const block = blocks.find((candidate) => candidate.command === command)
      if (!block) return [`the step \`${name}\` did not run`]
      return block.exitCode === 0 && !block.stopped ? [] : [`the step \`${name}\` failed`]
    })
  ]
}

/** The newest sealed bundle of this checkout for the commit, and what is wrong with it. */
export const localEvidence = (sha: string): { bundle?: string, problems: string[] } => {
  // Newest first
  const newest = readKeptRuns(process.cwd()).find(({ seal }) => seal.headSha === sha)
  if (!newest) return { problems: ['there is none'] }

  const steps = listedSteps(sha).filter(({ on }) => on !== 'ci')
  return { bundle: newest.bundle, problems: evidenceProblems(newest.bundle, sha, steps) }
}
