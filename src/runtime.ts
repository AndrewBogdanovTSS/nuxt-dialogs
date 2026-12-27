/** The entry `nuxt-dialogs/runtime`: what an app calls. It imports only `vue`. */
import { computed, hasInjectionContext, inject } from 'vue'
import type { App, Component, ComputedRef, InjectionKey, VNodeProps } from 'vue'
import { focused, setOpener } from './core/opener'
import { createDialogStack } from './core/stack'
import type { DialogEntry, DialogMode, DialogResult, DialogStackOptions } from './core/stack'

export { useDialogContext } from './core/context'
export type { DialogContext } from './core/context'
export type { DialogEntry, DialogMode, DialogResult, DialogStackOptions, DismissReason } from './core/stack'

/** What a component takes, its events too. A generic component is a function, the others have `new`. */
type ComponentProps<C> =
  C extends (props: infer Props, ...rest: any[]) => any ? Props
    : C extends new (...args: any[]) => { $props: infer Props } ? Props : any

/** `any` when the type of the component says nothing. Keeps props that depend on each other. */
type WithoutOwn<Props> = Props extends unknown ? Omit<Props, keyof VNodeProps | 'onResolve' | 'onDismiss'> : never

/** The props that `open()` takes. The package itself listens to `resolve` and `dismiss`. */
export type DialogProps<C> = WithoutOwn<ComponentProps<C>>

/** The value of the event `resolve`: `undefined` when it has none, `unknown` when there is no such event. */
export type DialogValue<C> =
  ComponentProps<C> extends { onResolve?: infer Listener }
    ? NonNullable<Listener> extends (...args: infer Args) => any ? Args[0] : unknown
    : unknown

/** The props can be left out when none of them is required. */
type OpenArguments<Props> =
  {} extends Props ? [props?: Props, options?: DialogOptions] : [props: Props, options?: DialogOptions]

export interface DialogOptions {
  /** How the dialog joins the others. `stack` by default. */
  mode?: DialogMode
}

/** What a host renders. */
export interface DialogContent {
  readonly component: Component
  readonly props: object
  /** What `defineDialog` returned. None when `useDialogs().open()` opened the component. */
  readonly dialog?: Dialog
}

export interface Dialog<Props = any, Value = unknown> {
  /** Options given here win over those of `defineDialog`. */
  readonly open: (...args: OpenArguments<Props>) => Promise<DialogResult<Value>>
  /** Dismisses it with the reason `close`, each time it is open. */
  readonly close: () => void
  /** Reactive. */
  readonly isOpen: boolean
}

export interface Dialogs {
  readonly open: <C extends Component>(component: C, ...args: OpenArguments<DialogProps<C>>) => Promise<DialogResult<DialogValue<C>>>
  readonly closeTop: () => void
  readonly closeAll: () => void
  /** From the bottom to the top, detached ones too. */
  readonly stack: ComputedRef<readonly DialogEntry<DialogContent>[]>
}

/** The dialogs of one app. */
interface AppDialogs extends Dialogs {
  readonly openContent: <Value>(content: DialogContent, options?: DialogOptions) => Promise<DialogResult<Value>>
}

const KEY: InjectionKey<AppDialogs> = Symbol('nuxt-dialogs')

/** The apps in this browser page, for calls outside of a component. Stays empty on the server. */
const inPage: AppDialogs[] = []

const isBrowser = () => typeof window !== 'undefined'

const createAppDialogs = (options: DialogStackOptions<DialogContent>): AppDialogs => {
  const stack = createDialogStack(options)
  const openContent = <Value>(content: DialogContent, { mode }: DialogOptions = {}) => {
    // Before the dialog opens: with the mode `replace` another one closes first and can move the focus
    const element = focused()
    const entry = stack.open<Value>(content, { mode })
    setOpener(entry, element, (other) => stack.entries.some((open) => open === other))
    return entry.result
  }
  return {
    openContent,
    open: (component, ...[props, options]) => openContent({ component, props: props ?? {} }, options),
    closeTop: stack.closeTop,
    closeAll: stack.closeAll,
    stack: computed(() => stack.entries)
  }
}

const currentDialogs = (): AppDialogs => {
  const found = (hasInjectionContext() ? inject(KEY, undefined) : undefined) ?? inPage.at(-1)
  if (found) return found
  if (isBrowser()) throw new Error('This app has no dialogs yet. Install them first: app.use(createDialogs())')
  // On the server nothing opens, so a call that cannot tell its app needs none
  return createAppDialogs({ ssr: true })
}

/** The Vue plugin that gives an app its stack. `ssr` follows from where it runs. */
export const createDialogs = ({ ssr = !isBrowser(), ...listeners }: DialogStackOptions<DialogContent> = {}) => ({
  install(app: App): void {
    const dialogs = createAppDialogs({ ssr, ...listeners })
    app.provide(KEY, dialogs)
    if (ssr) return
    inPage.push(dialogs)
    app.onUnmount(() => {
      inPage.splice(inPage.indexOf(dialogs), 1)
    })
  }
})

/**
 * A dialog that can be opened from anywhere. Safe at module level: it looks for the app only when it is
 * used, and keeps nothing itself.
 */
export const defineDialog = <C extends Component>(
  component: C, defaults: DialogOptions = {}
): Dialog<DialogProps<C>, DialogValue<C>> => {
  const own = () => currentDialogs().stack.value.filter(({ content }) => content.dialog === dialog)
  const dialog: Dialog<DialogProps<C>, DialogValue<C>> = {
    open: (...[props, options]) =>
      currentDialogs().openContent({ component, props: props ?? {}, dialog }, { ...defaults, ...options }),
    close: () => {
      for (const entry of own().reverse()) entry.dismiss('close')
    },
    get isOpen() {
      return own().length > 0
    }
  }
  return dialog
}

/** The dialogs of this app. In a component, call it in `setup`; the functions work anywhere after that. */
export const useDialogs = (): Dialogs => {
  const { open, closeTop, closeAll, stack } = currentDialogs()
  return { open, closeTop, closeAll, stack }
}
