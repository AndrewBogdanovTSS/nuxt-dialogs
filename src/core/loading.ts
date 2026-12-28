/** How far a surface has come: its code, or the data of an async `setup`, can take a while. */
import { shallowRef } from 'vue'
import type { ShallowRef } from 'vue'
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

/**
 * A ref for each surface, and not one reactive map for all: Vue keeps every key that somebody has read from a
 * reactive map, so on the server the surfaces of all requests would stay in memory.
 */
const progress = new WeakMap<object, ShallowRef<Progress>>()

/** Also for a surface that no host has rendered yet, so that whoever asks first hears of it later. */
const progressOf = (entry: object): ShallowRef<Progress> => {
  const known = progress.get(entry)
  if (known) return known
  const state = shallowRef<Progress>({ isShown: false, isLoading: false })
  progress.set(entry, state)
  return state
}

export const setProgress = (entry: object, state: Progress): void => {
  progressOf(entry).value = state
}

export const isShown = (entry: object): boolean => progressOf(entry).value.isShown

export const isLoading = (entry: object): boolean => progressOf(entry).value.isLoading

/**
 * Asks for the code of a lazy component now. Vue would do it only when it renders the component, which is
 * after the code of the presentation has come.
 */
export const loadCode = (component: object): void => {
  if (!('__asyncLoader' in component) || typeof component.__asyncLoader !== 'function') return
  // Vue gets the same promise later, and reports the error then
  void (component.__asyncLoader as () => Promise<unknown>)().catch(() => {})
}
