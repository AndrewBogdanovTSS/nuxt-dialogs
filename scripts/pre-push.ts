/** Stops a push of a commit without good evidence. Gathers it first when the commit is checked out. */
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { git, listedSteps, localEvidence } from './evidence.ts'

const head = git('rev-parse', 'HEAD')

/** The evidence for the commit. Gathered now when there is none and the commit is checked out. */
const evidenceFor = (sha: string): ReturnType<typeof localEvidence> => {
  const found = localEvidence(sha)
  if (found.bundle !== undefined || sha !== head) return found
  spawnSync('pnpm --silent evidence --quiet', { shell: true, stdio: ['ignore', 'inherit', 'inherit'] })
  return localEvidence(sha)
}

const check = (ref: string, sha: string): boolean => {
  const at = `${ref} (${sha.slice(0, 7)})`
  if (listedSteps(sha).length === 0) {
    console.log(`${at} lists no evidence steps, so there is nothing to hold it to`)
    return true
  }

  const { problems } = evidenceFor(sha)
  if (problems.length === 0) return true

  console.error(`No push of ${at}. Its evidence is not good: ${problems.join('; ')}.`)
  console.error(sha === head
    ? 'Fix the cause, commit, and push again. If only the working tree was the cause, run: pnpm evidence'
    : 'Check that commit out and run: pnpm evidence')
  return false
}

// One line per ref: <local ref> <local sha> <remote ref> <remote sha>. A deleted ref has a zero sha.
const pushed = readFileSync(0, 'utf8').split('\n').filter(Boolean).flatMap((line) => {
  const [ref = '', sha = ''] = line.split(' ')
  return /^0+$/.test(sha) ? [] : [{ ref, sha: git('rev-parse', `${sha}^{commit}`) }]
})

if (!pushed.map(({ ref, sha }) => check(ref, sha)).every(Boolean)) process.exitCode = 1
