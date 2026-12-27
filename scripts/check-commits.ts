/**
 * Holds commits to the rules in AGENTS.md: made by a person, with no attribution line and no link
 * to a chat.
 *
 *   node scripts/check-commits.ts                    the commits this branch adds to origin/main
 *   node scripts/check-commits.ts --message <file>   the commit being made, for the commit-msg hook
 *
 * It needs nothing from node_modules, so the hook works before the dependencies are installed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { identityProblems, messageProblems, withoutComments } from './commit-rules.ts'
import type { Identity } from './commit-rules.ts'

const BASE = 'origin/main'

const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })

const resolves = (ref: string): boolean => {
  try {
    git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`)
    return true
  }
  catch {
    return false
  }
}

interface Commit { sha: string, author: Identity, committer: Identity, message: string }

const FIELDS = ['%h', '%an', '%ae', '%cn', '%ce', '%B']

const commitsIn = (...revisions: string[]): Commit[] => {
  const values = git('log', `--format=${FIELDS.map((field) => `${field}%x00`).join('')}`, ...revisions).split('\0')
  return Array.from({ length: Math.floor(values.length / FIELDS.length) }, (_, index) => {
    const [sha = '', author = '', authorEmail = '', committer = '', committerEmail = '', message = '']
      = values.slice(index * FIELDS.length)
    return {
      sha: sha.trim(),
      author: { role: 'author', name: author, email: authorEmail },
      committer: { role: 'committer', name: committer, email: committerEmail },
      message
    }
  })
}

const currentIdentity = (role: Identity['role']): Identity => {
  const ident = git('var', role === 'author' ? 'GIT_AUTHOR_IDENT' : 'GIT_COMMITTER_IDENT')
  const [, name = '', email = ''] = /^(.*) <(.*)> \d+ [+-]\d{4}\s*$/.exec(ident) ?? []
  return { role, name, email }
}

const checkMessage = (file: string): number => {
  const problems = [
    ...identityProblems(currentIdentity('author')),
    ...identityProblems(currentIdentity('committer')),
    ...messageProblems(withoutComments(readFileSync(file, 'utf8')))
  ]
  for (const problem of problems) console.error(`This commit ${problem}`)
  if (problems.length > 0) console.error('See "Commits and pull requests" in AGENTS.md.')
  return problems.length > 0 ? 1 : 0
}

const checkBranch = (): number => {
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    console.error('This clone is shallow, so its commits cannot be checked. Run: git fetch --unshallow')
    return 1
  }

  // Before the first push there is no base, and every commit counts. On main itself the range is
  // empty: then HEAD is checked, because a squash merge writes a new message there.
  const range = resolves(BASE) ? commitsIn('HEAD', `^${BASE}`) : commitsIn('HEAD')
  const commits = range.length > 0 ? range : commitsIn('-1', 'HEAD')

  let failed = 0
  for (const { sha, author, committer, message } of commits) {
    const problems = [...identityProblems(author), ...identityProblems(committer), ...messageProblems(message)]
    if (problems.length > 0) failed++
    for (const problem of problems) console.error(`${sha} "${message.split('\n')[0]}" ${problem}`)
  }

  console.log(`${commits.length} commit(s) checked, ${failed} failed`)
  if (failed > 0) console.error('See "Commits and pull requests" in AGENTS.md.')
  return failed > 0 ? 1 : 0
}

const args = process.argv.slice(2)
const [flag, file] = args
if (args.length === 0) process.exitCode = checkBranch()
else if (args.length === 2 && flag === '--message' && file) process.exitCode = checkMessage(file)
else {
  console.error('Usage: node scripts/check-commits.ts [--message <file>]')
  process.exitCode = 2
}
