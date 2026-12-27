/** The rules for commits in AGENTS.md, as data and pure functions. */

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

export interface Identity { role: 'author' | 'committer', name: string, email: string }

export const identityProblems = ({ role, name, email }: Identity): string[] =>
  TOOL_NAMES.some((pattern) => pattern.test(name.trim())) || TOOL_EMAIL.test(email.trim())
    ? [`names a tool as ${role}: ${name}`]
    : []

export const messageProblems = (message: string): string[] =>
  MESSAGE_RULES.filter(({ rule }) => rule.test(message)).map(({ problem }) => problem)

/** What git itself drops from the edited message: the diff of `commit --verbose`, and comments. */
export const withoutComments = (message: string): string =>
  message
    .replace(/^# -+ >8 -+[\s\S]*$/m, '')
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n')
