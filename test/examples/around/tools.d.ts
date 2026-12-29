/** What the examples take from tools that are not installed here. No import at the top, or these would not be new modules. */
declare module '@storybook/vue3-vite' {
  export const setup: (prepare: (app: import('vue').App) => void) => void
}

declare module 'vitest' {
  export const it: (name: string, test: () => Promise<void>) => void
  export const expect: { poll: <T>(read: () => T) => { toBe: (expected: T) => Promise<void> } }
}
