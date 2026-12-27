/** How far a surface has come: its code, or the data of an async `setup`, can take a while. */
import { shallowReactive } from 'vue'
import type { ContentSize, SurfaceOptions } from './types'

export interface SizeOptions {
  /** For each presentation its sizes by name, for the option `whileLoading` of a surface. */
  sizes?: Readonly<Record<string, Readonly<Record<string, ContentSize>>>>
}

export type WhileLoading = 'hide' | 'show' | ContentSize

/**
 * Gives what a surface shows while it is loading. For the name of a size, `possible` are the presentations that
 * the surface can open in, and `current` is the one at the width of this moment.
 */
export const createSizes = ({ sizes = {} }: SizeOptions) => (
  option: SurfaceOptions['whileLoading'] = 'hide', possible: readonly string[], current?: string
): WhileLoading => {
  if (typeof option === 'object' || option === 'hide' || option === 'show') return option
  const sizeIn = (presentation: string): ContentSize => {
    const size = sizes[presentation]?.[option]
    if (!size) throw new Error(`There is no size "${String(option)}" for the presentation "${presentation}". Give it one under \`sizes\``)
    return size
  }
  // Each of them, so that a missing size is an error at every width
  for (const presentation of possible) sizeIn(presentation)
  return current === undefined ? 'hide' : sizeIn(current)
}

export interface Progress {
  /** The user can see its window, or its content when it has none. */
  readonly isShown: boolean
  /** Its content is not there yet. */
  readonly isLoading: boolean
}

/** Reactive. A surface that no host has rendered yet has none. */
const progress = shallowReactive(new WeakMap<object, Progress>())

export const setProgress = (entry: object, state: Progress): void => {
  progress.set(entry, state)
}

export const isShown = (entry: object): boolean => progress.get(entry)?.isShown ?? false

export const isLoading = (entry: object): boolean => progress.get(entry)?.isLoading ?? false

/**
 * Asks for the code of a lazy component now. Vue would do it only when it renders the component, which is
 * after the code of the presentation has come.
 */
export const loadCode = (component: object): void => {
  if (!('__asyncLoader' in component) || typeof component.__asyncLoader !== 'function') return
  // Vue gets the same promise later, and reports the error then
  void (component.__asyncLoader as () => Promise<unknown>)().catch(() => {})
}
