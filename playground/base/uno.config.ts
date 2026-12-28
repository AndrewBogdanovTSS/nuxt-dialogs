import { defineConfig, presetWind4 } from 'unocss'
import { breakpoints } from './breakpoints'

/** `app/assets/theme.css` has their values, for a light page and for a dark one. */
const colors = ['page', 'muted', 'accented', 'line', 'fg', 'strong', 'dim', 'primary', 'on-primary']
const button = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors aria-disabled:opacity-60'

export default defineConfig({
  presets: [presetWind4()],
  theme: {
    breakpoint: Object.fromEntries(Object.entries(breakpoints).map(([name, width]) => [name, `${width}px`])),
    colors: Object.fromEntries(colors.map((name) => [name, `var(--${name})`])),
    font: { sans: "'Inter Variable', system-ui, sans-serif", heading: "'Outfit Variable', system-ui, sans-serif" }
  },
  shortcuts: {
    button: `${button} border-line bg-accented/50 text-strong hover:bg-accented`,
    'button-main': `${button} border-primary bg-primary text-on-primary hover:bg-primary/85`,
    'button-danger': `${button} border-red-700 bg-red-700 text-white hover:bg-red-800`,
    field: 'w-full rounded-md border border-line bg-page px-3 py-2 text-strong',
    link: 'text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary',
    card: 'rounded-lg border border-line p-4 sm:p-6',
    'code-block': 'overflow-x-auto rounded-md border border-line bg-muted p-4 text-[13px] leading-relaxed text-strong font-mono'
  }
})
