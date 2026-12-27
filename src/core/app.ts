/** The dialogs of each app, and how a call finds its app. */
import { computed, hasInjectionContext, inject } from 'vue'
import type { App, InjectionKey } from 'vue'
import { focused, setOpener } from './opener'
import { createPlaces } from './places'
import type { Places } from './places'
import { createDialogStack } from './stack'
import type { DialogResult, DialogStackOptions } from './stack'
import type { DialogContent, DialogOptions, Dialogs } from './types'

/** The dialogs of one app. */
export interface AppDialogs extends Dialogs {
  readonly openContent: <Value>(content: DialogContent, options?: DialogOptions) => Promise<DialogResult<Value>>
  readonly places: Places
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
    stack: computed(() => stack.entries),
    places: createPlaces()
  }
}

/** The dialogs of the app that the call belongs to. */
export const currentDialogs = (): AppDialogs => {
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
