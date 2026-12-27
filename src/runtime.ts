/** The entry `nuxt-dialogs/runtime`: what an app calls. It imports only `vue`. */
import { computed, hasInjectionContext, inject } from 'vue'
import type { App, Component, ComputedRef, InjectionKey } from 'vue'
import { createDialogStack } from './core/stack'
import type { DialogEntry, DialogMode, DialogResult, DialogStackOptions } from './core/stack'

export type { DialogEntry, DialogMode, DialogResult, DialogStackOptions, DismissReason } from './core/stack'

export type DialogProps = Record<string, unknown>

export interface DialogOptions {
  /** How the dialog joins the others. `stack` by default. */
  mode?: DialogMode
}

/** What a host renders. */
export interface DialogContent {
  readonly component: Component
  readonly props: DialogProps
  /** What `defineDialog` returned. None when `useDialogs().open()` opened the component. */
  readonly dialog?: Dialog
}

export interface Dialog {
  /** Options given here win over those of `defineDialog`. */
  readonly open: (props?: DialogProps, options?: DialogOptions) => Promise<DialogResult>
  /** Dismisses it with the reason `close`, each time it is open. */
  readonly close: () => void
  /** Reactive. */
  readonly isOpen: boolean
}

export interface Dialogs {
  readonly open: (component: Component, props?: DialogProps, options?: DialogOptions) => Promise<DialogResult>
  readonly closeTop: () => void
  readonly closeAll: () => void
  /** From the bottom to the top, detached ones too. */
  readonly stack: ComputedRef<readonly DialogEntry<DialogContent>[]>
}

/** The dialogs of one app. */
interface AppDialogs extends Dialogs {
  readonly openContent: (content: DialogContent, options?: DialogOptions) => Promise<DialogResult>
}

const KEY: InjectionKey<AppDialogs> = Symbol('nuxt-dialogs')

/** The apps in this browser page, for calls outside of a component. Stays empty on the server. */
const inPage: AppDialogs[] = []

const isBrowser = () => typeof window !== 'undefined'

const createAppDialogs = (options: DialogStackOptions<DialogContent>): AppDialogs => {
  const stack = createDialogStack(options)
  const openContent: AppDialogs['openContent'] = (content, { mode } = {}) => stack.open(content, { mode }).result
  return {
    openContent,
    open: (component, props = {}, own) => openContent({ component, props }, own),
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
export const defineDialog = (component: Component, defaults: DialogOptions = {}): Dialog => {
  const own = () => currentDialogs().stack.value.filter(({ content }) => content.dialog === dialog)
  const dialog: Dialog = {
    open: (props = {}, options) => currentDialogs().openContent({ component, props, dialog }, { ...defaults, ...options }),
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
