/** What the package tells a presentation and the components inside a dialog (DEC-0007). */
import { inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { PresentationName } from './types'

export interface DialogContext<Value = unknown> {
  /** False from the start of the leave transition. */
  readonly open: Readonly<Ref<boolean>>
  /** The next one that `closeTop()` closes. */
  readonly isTop: Readonly<Ref<boolean>>
  /** No dialog of the order is open above, except those inside this one. A focus trap follows it. */
  readonly isActive: Readonly<Ref<boolean>>
  /** The content is not there yet. A presentation sees it only with the option `whileLoading`. */
  readonly isLoading: Readonly<Ref<boolean>>
  /** What stands around the dialog, or null for nothing. The same until it closes. */
  readonly presentation: Readonly<Ref<PresentationName | null>>
  /** For the z-index. */
  readonly level: Readonly<Ref<number>>
  /**
   * Where the focus was when the dialog opened, or null. Read it when the dialog closes: the element can
   * leave the page before that. It is not reactive.
   */
  readonly opener: Readonly<Ref<Element | null>>
  /** The element that the dialog stands at, or null when it stands over the page. The same until it closes. */
  readonly anchor: Readonly<Ref<Element | null>>
  readonly resolve: (value: Value) => void
  /** With the reason `user`. */
  readonly dismiss: () => void
}

export const CONTEXT: InjectionKey<DialogContext> = Symbol('nuxt-dialogs context')

/** For a presentation and for any component inside a dialog. Call it in `setup`. */
export const useDialogContext = <Value = unknown>(): DialogContext<Value> => {
  const context = inject(CONTEXT, undefined)
  if (!context) throw new Error('useDialogContext() works only inside a dialog')
  return context as DialogContext<Value>
}
