---
id: DEC-0001
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - No commit has a tool as author or committer, an attribution line or a link to a chat; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0001: commits name only people

## Context

Coding agents add themselves to commits: as author, as a `Co-Authored-By` line, or as a link to the
chat. A rule written down for them is not enough, because an agent in a cloud session may never
read it.

## Decision

A commit names the person who answers for it. `scripts/check-commits.ts` holds commits to that in
two places:

- the `commit-msg` hook, before the commit exists;
- the step `commits` of `pnpm evidence`, for every commit the branch adds to `origin/main`. CI runs
  it too, so a commit made without the hook does not pass.

`.claude/settings.json` switches the lines off at their source.

## Consequences

- `HEAD` is always checked, also on `main`. A squash merge writes a new message there, and GitHub
  adds `Co-authored-by` when the squashed commits have several authors.
- Dependency bots such as Renovate pass. The rule is about tools that write code for a person.
- "Claude" is also a first name. The check refuses it alone, with a model name or with a vendor's
  address, and accepts it with a surname.
- Pull request titles and descriptions are not checked by a machine.
