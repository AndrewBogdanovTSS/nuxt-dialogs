import { defineConfig, presetWind4 } from 'unocss'
import { breakpoints } from './breakpoints'

/** `app/assets/theme.css` has their values, for a light page and for a dark one. */
const colors = ['page', 'muted', 'accented', 'line', 'fg', 'strong', 'primary', 'on-primary', 'glow']
/** The greys of the presentations, with a little of the navy of the page. Their code stays the one that any app can copy. */
const neutral = {
  100: '#f1f5f3', 200: '#e1e7e4', 300: '#c5d0cb', 400: '#93a19c', 600: '#586174', 700: '#363e54', 800: '#232c52', 900: '#0e1435', 950: '#020420'
}
const moves = ['color', 'background-color', 'border-color', 'scale'].map((name) => `${name}_350ms_var(--ease)`).join()
const button = `min-w-24 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium [transition:${moves}] motion-safe:active:scale-97 aria-disabled:opacity-60`

export default defineConfig({
  presets: [presetWind4()],
  theme: {
    breakpoint: Object.fromEntries(Object.entries(breakpoints).map(([name, width]) => [name, `${width}px`])),
    colors: { ...Object.fromEntries(colors.map((name) => [name, `var(--${name})`])), dim: 'var(--quiet)', neutral },
    font: {
      sans: "'Outfit Variable', 'Outfit Fallback', system-ui, sans-serif",
      heading: "'Bruno Ace', 'Outfit Variable', 'Outfit Fallback', system-ui, sans-serif"
    }
  },
  shortcuts: {
    button: `${button} border-line bg-page text-strong hover:border-glow`,
    'button-main': `${button} border-primary bg-primary text-on-primary hover:bg-primary/85`,
    'button-danger': `${button} border-red-700 bg-red-700 text-white hover:bg-red-800`,
    field: 'w-full rounded-lg border border-line bg-page px-3 py-2 text-strong',
    /** A link of the navigation, or a button for its menu. The line below the current one is that of the titles. */
    'nav-link': `relative w-fit flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 text-sm text-dim transition-colors duration-350 hover:text-strong focus-visible:-outline-offset-2! aria-expanded:text-strong aria-[current]:text-strong
      after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-glow after:transition-transform after:duration-350 after:content-empty aria-[current]:after:scale-x-100`,
    link: 'text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary',
    card: 'rounded-xl border border-line bg-muted p-4 sm:p-6',
    kicker: 'text-[13px] uppercase tracking-[0.14em] text-primary',
    /** The column of the pages. */
    column: 'mx-auto w-full max-w-295 px-[clamp(16px,4vw,40px)]',
    'code-block': 'overflow-x-auto rounded-xl border border-line bg-muted p-4 text-[13px] leading-relaxed text-strong font-mono'
  }
})
