/** What the package tells a presentation and the components inside a surface (DEC-0007). */
import { inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { PresentationName } from './types'

export interface SurfaceContext<Value = unknown> {
  /** False from the start of the leave transition. */
  readonly open: Readonly<Ref<boolean>>
  /** The next one that `closeTop()` closes. */
  readonly isTop: Readonly<Ref<boolean>>
  /** No surface of the order is open above, except those inside this one. A focus trap follows it. */
  readonly isActive: Readonly<Ref<boolean>>
  /** The content is not there yet. A presentation sees it only with the option `whileLoading`. */
  readonly isLoading: Readonly<Ref<boolean>>
  /** What stands around the surface, or null for nothing. The same until it closes. */
  readonly presentation: Readonly<Ref<PresentationName | null>>
  /** For the z-index. */
  readonly level: Readonly<Ref<number>>
  /**
   * Where the focus was when the surface opened, or null. Read it when the surface closes: the element can
   * leave the page before that. It is not reactive.
   */
  readonly opener: Readonly<Ref<Element | null>>
  /** The element that the surface stands at, or null when it stands over the page. The same until it closes. */
  readonly anchor: Readonly<Ref<Element | null>>
  readonly resolve: (value: Value) => void
  /** With the reason `user`. */
  readonly dismiss: () => void
}

export const CONTEXT: InjectionKey<SurfaceContext> = Symbol('vue-hoverboard context')

/**
 * For a presentation and for any component inside a surface. Call it in `setup`. Outside of a surface it throws. A
 * component that can stand in a page too takes `{ optional: true }`, and gets `undefined` there.
 */
// A function and not an arrow, because the option decides about the type
export function useSurfaceContext<Value = unknown>(options?: { optional?: false }): SurfaceContext<Value>
export function useSurfaceContext<Value = unknown>(options: { optional?: boolean }): SurfaceContext<Value> | undefined
export function useSurfaceContext({ optional = false }: { optional?: boolean } = {}): SurfaceContext | undefined {
  const context = inject(CONTEXT, undefined)
  if (!context && !optional) throw new Error('useSurfaceContext() works only inside a surface')
  return context
}
