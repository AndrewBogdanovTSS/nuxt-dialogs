/** The dialogs of one app and how each of them ends. Renders nothing. The rules are in DEC-0003. */
import { shallowRef } from 'vue'

export type DismissReason = 'user' | 'close' | 'replaced' | 'navigation' | 'unmounted' | 'ssr' | 'error'

/** How a dialog ended. `value` cannot be read until `status` is checked (DEC-0002). */
export type DialogResult<T = unknown> =
  | { status: 'resolved', value: T }
  | { status: 'dismissed', reason: DismissReason, error?: unknown }

/**
 * How a dialog joins the others: on top of them, in place of the top one unless that holds its anchor, or
 * outside the order, like a banner or a tooltip.
 */
export type DialogMode = 'stack' | 'replace' | 'detached'

export interface EntryOptions<Content> {
  /** `stack` by default. */
  mode?: DialogMode
  /**
   * The dialog that holds the anchor of this one (DEC-0005). When it closes, this one does too. The stack
   * itself knows no elements.
   */
  parent?: DialogEntry<Content>
}

export interface DialogEntry<Content, T = unknown> {
  /** What a host renders. The stack never looks inside. */
  readonly content: Content
  readonly mode: DialogMode
  readonly parent: DialogEntry<Content> | undefined
  /** The next one that `closeTop()` closes. Reactive. */
  readonly isTop: boolean
  /** No dialog of the order that the user can see is open above, except those inside this one (DEC-0007). Reactive. */
  readonly isActive: boolean
  /** For the z-index. Above every dialog that is open, and the same until this one closes. */
  readonly level: number
  readonly result: Promise<DialogResult<T>>
  /** Only the first call of `resolve` or `dismiss` counts. */
  resolve(value: T): void
  dismiss(reason: DismissReason, error?: unknown): void
}

export interface DialogStack<Content> {
  /** From the bottom to the top, detached ones too. Reactive. */
  readonly entries: readonly DialogEntry<Content>[]
  open<T = unknown>(content: Content, options?: EntryOptions<Content>): DialogEntry<Content, T>
  readonly closeTop: () => void
  /** Detached dialogs close last. Dialogs that open in response stay open. */
  readonly closeAll: () => void
}

export interface DialogStackOptions<Content> {
  /** On the server nothing opens: every `open()` settles at once with the reason `ssr`. */
  ssr?: boolean
  /** Whether the user can see an open dialog. Every one by default: the stack itself renders nothing. */
  isShown?: (entry: DialogEntry<Content>) => boolean
  onOpen?: (entry: DialogEntry<Content>) => void
  onClose?: (entry: DialogEntry<Content>, result: DialogResult) => void
}

/** The error of a listener belongs to the app. The stack reports it like any uncaught error and goes on. */
const notify = (listener: () => void): void => {
  try {
    listener()
  }
  catch (error) {
    queueMicrotask(() => {
      throw error
    })
  }
}

/** Whether the dialog is `holder` or has its anchor inside it, also through other dialogs. */
const isWithin = <Content>(entry: DialogEntry<Content> | undefined, holder: DialogEntry<Content>): boolean =>
  entry !== undefined && (entry === holder || isWithin(entry.parent, holder))

/** One for each app and never one for a module: on the server, requests share modules. */
export const createDialogStack = <Content>(
  { ssr = false, isShown = () => true, onOpen, onClose }: DialogStackOptions<Content> = {}
): DialogStack<Content> => {
  const entries = shallowRef<readonly DialogEntry<Content>[]>([])
  const ordered = () => entries.value.filter(({ mode }) => mode !== 'detached')
  const detached = () => entries.value.filter(({ mode }) => mode === 'detached')

  const open = <T>(content: Content, { mode = 'stack', parent }: EntryOptions<Content> = {}): DialogEntry<Content, T> => {
    const top = ordered().at(-1)
    if (mode === 'replace' && top && !isWithin(parent, top)) top.dismiss('replaced')

    let answer!: (result: DialogResult<T>) => void
    const result = new Promise<DialogResult<T>>((resolve) => {
      answer = resolve
    })

    const settle = (outcome: DialogResult<T>): void => {
      if (!entries.value.includes(entry)) return
      entries.value = entries.value.filter((other) => other !== entry)
      answer(outcome)
      notify(() => onClose?.(entry, outcome))
      for (const inside of entries.value.filter(({ parent: holder }) => holder === entry)) inside.dismiss('unmounted')
    }

    const entry: DialogEntry<Content, T> = {
      content,
      mode,
      parent,
      get isTop() {
        return ordered().at(-1) === entry
      },
      get isActive() {
        const order = ordered()
        const place = order.indexOf(entry)
        return place >= 0 && order.slice(place + 1).every((above) => isWithin(above, entry) || !isShown(above))
      },
      level: (entries.value.at(-1)?.level ?? 0) + 1,
      result,
      resolve: (value) => settle({ status: 'resolved', value }),
      dismiss: (reason, error) =>
        settle(reason === 'error' ? { status: 'dismissed', reason, error } : { status: 'dismissed', reason })
    }

    if (ssr) answer({ status: 'dismissed', reason: 'ssr' })
    else {
      entries.value = [...entries.value, entry]
      notify(() => onOpen?.(entry))
    }
    return entry
  }

  return {
    get entries() {
      return entries.value
    },
    open,
    closeTop: () => ordered().at(-1)?.dismiss('close'),
    closeAll: () => {
      for (const entry of [...detached(), ...ordered()].reverse()) entry.dismiss('close')
    }
  }
}
