/**
 * Holds commits to the rules in AGENTS.md: made by a person, with no attribution line and no link
 * to a chat.
 *
 *   node scripts/check-commits.ts                    the commits this branch adds to origin/main
 *   node scripts/check-commits.ts --message <file>   the commit being made, for the commit-msg hook
 *
 * It imports only Node, so the hook works before the dependencies are installed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'

const BASE = 'origin/main'

const TOOL = '(?:claude|anthropic|openai|chatgpt|codex|copilot|cursor|devin|gemini|aider)'

// "Claude" is also a first name, so it counts alone, with a model name or from a vendor's address.
const TOOL_NAMES = [
  /^claude(?:\s+(?:ai|bot|code|fable|haiku|opus|sonnet)\b.*|\s*[([].*)?$/i,
  /\b(?:anthropic|openai|chatgpt|codex|copilot|devin)\b/i,
  /^(?:cursor|gemini|aider)\b/i
]
const TOOL_EMAIL = /@(?:[\w-]+\.)*(?:anthropic\.com|claude\.ai|openai\.com|cursor\.(?:com|sh)|devin\.ai)$/i

const MESSAGE_RULES: { rule: RegExp, problem: string }[] = [
  { rule: /^\s*co-authored-by\s*:/im, problem: 'has a Co-Authored-By line' },
  { rule: /^\s*claude-session\s*:/im, problem: 'has a Claude-Session line' },
  { rule: new RegExp(`^\\W*generated (?:with|by)\\b.*\\b${TOOL}\\b`, 'im'), problem: 'has a "Generated with" line' },
  { rule: /\bclaude\.ai\//i, problem: 'links to a chat (claude.ai)' }
]

interface Identity { role: 'author' | 'committer', name: string, email: string }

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

const identityProblems = ({ role, name, email }: Identity): string[] =>
  TOOL_NAMES.some((pattern) => pattern.test(name.trim())) || TOOL_EMAIL.test(email.trim())
    ? [`names a tool as ${role}: ${name}`]
    : []

const messageProblems = (message: string): string[] =>
  MESSAGE_RULES.filter(({ rule }) => rule.test(message)).map(({ problem }) => problem)

/** What git itself drops from the edited message: the diff of `commit --verbose`, and comments. */
const withoutComments = (message: string): string =>
  message
    .replace(/^# -+ >8 -+[\s\S]*$/m, '')
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n')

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

  // HEAD is always checked: on main itself the range is empty, and a squash merge writes a new
  // message there. Before the first push there is no base, and every commit counts.
  const range = resolves(BASE) ? ['HEAD', `^${BASE}`] : ['HEAD']
  const commits = new Set([
    git('rev-parse', 'HEAD').trim(),
    ...git('rev-list', ...range).split('\n').filter(Boolean)
  ])

  let failed = 0
  for (const commit of commits) {
    const [sha = '', author = '', authorEmail = '', committer = '', committerEmail = '', message = '']
      = git('show', '--no-patch', '--format=%h%x00%an%x00%ae%x00%cn%x00%ce%x00%B', commit).split('\0')
    const problems = [
      ...identityProblems({ role: 'author', name: author, email: authorEmail }),
      ...identityProblems({ role: 'committer', name: committer, email: committerEmail }),
      ...messageProblems(message)
    ]
    if (problems.length > 0) failed++
    for (const problem of problems) console.error(`${sha} "${message.split('\n')[0]}" ${problem}`)
  }

  console.log(`${commits.size} commit(s) checked, ${failed} failed`)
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
