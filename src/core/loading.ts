/** How far a dialog has come: its code, or the data of an async `setup`, can take a while. */
import { shallowReactive } from 'vue'
import type { ContentSize, DialogOptions } from './types'

export interface SizeOptions {
  /** A size for each name, for the option `whileLoading` of a dialog. */
  sizes?: Readonly<Record<string, ContentSize>>
}

export type WhileLoading = 'hide' | 'show' | ContentSize

/** Gives what a dialog shows while it is loading, with the size for a name. */
export const createSizes = ({ sizes = {} }: SizeOptions) => (option: DialogOptions['whileLoading'] = 'hide'): WhileLoading => {
  if (typeof option === 'object' || option === 'hide' || option === 'show') return option
  const size = sizes[option as string]
  if (!size) throw new Error(`There is no size "${String(option)}". Give it a \`minWidth\` or a \`minHeight\` under \`sizes\``)
  return size
}

export interface Progress {
  /** The user can see its window, or its content when it has none. */
  readonly isShown: boolean
  /** Its content is not there yet. */
  readonly isLoading: boolean
}

/** Reactive. A dialog that no host has rendered yet has none. */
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
