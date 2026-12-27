/** The dialogs of one app and how each of them ends. Renders nothing. The rules are in DEC-0003. */
import { shallowRef } from 'vue'

export type DismissReason = 'user' | 'close' | 'replaced' | 'navigation' | 'unmounted' | 'ssr' | 'error'

/** How a dialog ended. `value` cannot be read until `status` is checked (DEC-0002). */
export type DialogResult<T = unknown> =
  | { status: 'resolved', value: T }
  | { status: 'dismissed', reason: DismissReason, error?: unknown }

export interface DialogEntry<Content, T = unknown> {
  /** What a host renders. The stack never looks inside. */
  readonly content: Content
  /** For the z-index. Above every dialog that is open, and the same until this one closes. */
  readonly level: number
  readonly result: Promise<DialogResult<T>>
  /** Only the first call of `resolve` or `dismiss` counts. */
  resolve(value: T): void
  dismiss(reason: DismissReason, error?: unknown): void
}

export interface DialogStack<Content> {
  /** From the bottom to the top. Reactive. */
  readonly entries: readonly DialogEntry<Content>[]
  open<T = unknown>(content: Content): DialogEntry<Content, T>
  closeTop(): void
  /** Dialogs that open in response stay open. */
  closeAll(): void
}

export interface DialogStackOptions<Content> {
  /** On the server nothing opens: every `open()` settles at once with the reason `ssr`. */
  ssr?: boolean
  onOpen?: (entry: DialogEntry<Content>) => void
  onClose?: (entry: DialogEntry<Content>, result: DialogResult) => void
}

/** One for each app and never one for a module: on the server, requests share modules. */
export const createDialogStack = <Content>(
  { ssr = false, onOpen, onClose }: DialogStackOptions<Content> = {}
): DialogStack<Content> => {
  const entries = shallowRef<readonly DialogEntry<Content>[]>([])

  const open = <T>(content: Content): DialogEntry<Content, T> => {
    let answer: (result: DialogResult<T>) => void = () => {}
    const result = new Promise<DialogResult<T>>((resolve) => {
      answer = resolve
    })

    const settle = (outcome: DialogResult<T>): void => {
      if (!entries.value.includes(entry)) return
      entries.value = entries.value.filter((other) => other !== entry)
      answer(outcome)
      onClose?.(entry, outcome)
    }

    const entry: DialogEntry<Content, T> = {
      content,
      level: (entries.value.at(-1)?.level ?? 0) + 1,
      result,
      resolve: (value) => settle({ status: 'resolved', value }),
      dismiss: (reason, error) =>
        settle(reason === 'error' ? { status: 'dismissed', reason, error } : { status: 'dismissed', reason })
    }

    if (ssr) answer({ status: 'dismissed', reason: 'ssr' })
    else {
      entries.value = [...entries.value, entry]
      onOpen?.(entry)
    }
    return entry
  }

  return {
    get entries() {
      return entries.value
    },
    open,
    closeTop: () => entries.value.at(-1)?.dismiss('close'),
    closeAll: () => {
      for (const entry of [...entries.value].reverse()) entry.dismiss('close')
    }
  }
}
