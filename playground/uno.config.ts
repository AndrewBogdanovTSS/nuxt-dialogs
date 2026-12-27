import { defineConfig, presetWind4 } from 'unocss'
import { breakpoints } from './breakpoints'

export default defineConfig({
  presets: [presetWind4()],
  theme: {
    breakpoint: Object.fromEntries(Object.entries(breakpoints).map(([name, width]) => [name, `${width}px`]))
  },
  shortcuts: {
    button: 'cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-100',
    'button-main': 'cursor-pointer rounded-md border border-teal-700 bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800',
    field: 'w-full rounded-md border border-slate-300 bg-white px-3 py-2'
  }
})
