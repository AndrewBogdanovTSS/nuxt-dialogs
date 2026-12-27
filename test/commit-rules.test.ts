import { describe, expect, it } from 'vite-plus/test'
import { identityProblems, messageProblems, withoutComments } from '../scripts/commit-rules.ts'

describe('identityProblems', () => {
  const problems = (name: string, email = 'someone@example.com') => identityProblems({ role: 'author', name, email })

  it.each([
    ['Claude'], ['Claude Code'], ['Claude (Opus)'], ['GitHub Copilot'], ['Cursor Agent'], ['openai-codex'],
    ['Someone', 'noreply@anthropic.com']
  ])('refuses %s', (...identity) => {
    expect(problems(...identity as [string, string?])).toEqual([`names a tool as author: ${identity[0]}`])
  })

  it.each([['Claude Dupont'], ['Ada Lovelace'], ['renovate[bot]'], ['GitHub', 'noreply@github.com']])('accepts %s', (...identity) => {
    expect(problems(...identity as [string, string?])).toEqual([])
  })
})

describe('messageProblems', () => {
  it.each([
    ['a co-author', 'feat: x\n\nCo-authored-by: A <a@example.com>', 'has a Co-Authored-By line'],
    ['a session', 'feat: x\n\nClaude-Session: 1', 'has a Claude-Session line'],
    ['a footer', 'feat: x\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)', 'has a "Generated with" line'],
    ['a chat link', 'feat: x\n\nSee https://claude.ai/code/1', 'links to a chat (claude.ai)']
  ])('refuses %s', (_, message, problem) => {
    expect(messageProblems(message)).toEqual([problem])
  })

  it('accepts a message that only mentions a tool or the rule', () => {
    expect(messageProblems('docs: how Claude reads AGENTS.md\n\nNo Co-Authored-By lines, no generated code.')).toEqual([])
  })
})

it('leaves out comments and the diff of a verbose commit', () => {
  const edited = 'feat: x\n# a comment\n# ------------------------ >8 ------------------------\n+Co-Authored-By: A'
  expect(withoutComments(edited).trim()).toBe('feat: x')
})
