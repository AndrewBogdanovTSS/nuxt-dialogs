/** What stands around a dialog, by name (DEC-0004). */
import type { Component } from 'vue'
import type { DialogPresentation, PresentationName } from './types'

export interface PresentationOptions {
  /** The component for each name. The one of `adaptive` stands around every dialog that names none. */
  presentations?: Readonly<Record<string, Component>>
  /** The smallest width of each breakpoint in pixels, for dialogs whose presentation depends on it. */
  breakpoints?: Readonly<Record<string, number>>
}

export interface Presentation {
  readonly name: PresentationName
  readonly component: Component
}

type ByWidth = Extract<DialogPresentation, object>

/** The names in the option of a dialog, one or one for each breakpoint. */
export const namesIn = (option: DialogPresentation = 'adaptive'): readonly string[] =>
  Object.values<string | false>(isByWidth(option) ? option : { option }).filter((name) => name !== false)

export const isByWidth = (option: DialogPresentation | undefined): option is ByWidth => typeof option === 'object'

/** Gives the presentation for the option of a dialog: at the width of this moment, or none. */
export const createPresentations = ({ presentations = {}, breakpoints = {} }: PresentationOptions) => {
  const find = (name: string | false): Presentation | undefined => {
    const component = name === false ? undefined : presentations[name]
    if (component) return { name: name as PresentationName, component }
    // The app does not have to register `adaptive`. The dialog brings its own window then.
    if (name === false || name === 'adaptive') return undefined
    throw new Error(`There is no presentation "${name}". Register a component for it under \`presentations\``)
  }

  const widthOf = (breakpoint: string): number => {
    const width = breakpoints[breakpoint]
    if (width === undefined) throw new Error(`There is no breakpoint "${breakpoint}". Give it a width under \`breakpoints\``)
    return width
  }

  return (option: DialogPresentation = 'adaptive'): Presentation | undefined => {
    if (!isByWidth(option)) return find(option)
    const { base, ...others } = option
    // Each of them, so that a wrong name is an error at every width
    const found = Object.entries<string | false>(others)
      .map(([breakpoint, name]) => ({ width: widthOf(breakpoint), presentation: find(name) }))
      .sort((one, other) => other.width - one.width)
    const fallback = find(base)
    const fitting = found.find(({ width }) => window.matchMedia(`(min-width: ${width}px)`).matches)
    return fitting ? fitting.presentation : fallback
  }
}
