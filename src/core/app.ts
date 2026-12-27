/** The dialogs of each app, and how a call finds its app. */
import { computed, hasInjectionContext, inject } from 'vue'
import type { App, InjectionKey } from 'vue'
import { readAnchor, setAnchor } from './anchor'
import { focused, setOpener } from './opener'
import { createPlaces } from './places'
import type { Places } from './places'
import { dialogAround } from './roots'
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
  const isOpen = (entry: object) => stack.entries.some((other) => other === entry)

  const places = createPlaces()

  const openContent = <Value>(content: DialogContent, { mode, anchor }: DialogOptions = {}) => {
    if (options.ssr) return stack.open<Value>(content).result

    // Before the dialog opens: with the mode `replace` another one closes first and can move the focus
    const opener = focused()
    const element = readAnchor(anchor)
    const parent = dialogAround(element)

    const old = places.inTheWay(stack.entries, content.dialog)
    // Otherwise the mode `replace` would also close the dialog below the old one
    const hasReplaced = mode === 'replace' && old.some(({ isTop }) => isTop)
    for (const entry of old) entry.dismiss('replaced')

    // An element in a dialog that is closing will soon be gone
    const isLost = parent !== undefined && !isOpen(parent)

    const entry = stack.open<Value>(content, { mode: hasReplaced ? 'stack' : mode, parent: isLost ? undefined : parent })
    setOpener(entry, opener, isOpen)
    if (element && !isLost) setAnchor(entry, element, () => entry.dismiss('unmounted'))
    return entry.result
  }
  return {
    openContent,
    open: (component, ...[props, options]) => openContent({ component, props: props ?? {} }, options),
    closeTop: stack.closeTop,
    closeAll: stack.closeAll,
    stack: computed(() => stack.entries),
    places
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
