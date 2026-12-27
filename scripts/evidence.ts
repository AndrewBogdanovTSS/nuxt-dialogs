/** What counts as good evidence for a commit. Shared by the pre-push hook and `pnpm review:start`. */
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { findArtifactBlocks, readKeptRuns } from 'evidence-layer'

export interface Step { name: string, command: string, on?: 'ci' }

export const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

/** The steps the commit itself lists, or none when it has no list yet. */
export const listedSteps = (sha: string): Step[] => {
  if (git('ls-tree', '--name-only', sha, 'package.json') === '') return []
  const manifest = JSON.parse(git('show', `${sha}:package.json`)) as { evidenceLayer?: { steps?: Step[] } }
  return manifest.evidenceLayer?.steps ?? []
}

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
