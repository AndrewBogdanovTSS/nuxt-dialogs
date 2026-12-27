/** The dialogs of each app, and how a call finds its app. */
import { computed, hasInjectionContext, inject, shallowRef } from 'vue'
import type { App, Component, InjectionKey, ShallowRef } from 'vue'
import { readAnchor, setAnchor } from './anchor'
import { createSizes, isShown } from './loading'
import type { SizeOptions, WhileLoading } from './loading'
import { focused, setOpener } from './opener'
import { createPlaces } from './places'
import type { Place, Places } from './places'
import { createPresentations, namesIn } from './presentation'
import type { PresentationOptions } from './presentation'
import { dialogAround } from './roots'
import { createDialogStack } from './stack'
import type { DialogEntry, DialogStackOptions } from './stack'
import type { DialogContent, DialogOptions, DialogProps, Dialogs, DialogValue, OpenArguments } from './types'

/** What opens. `props` are those that `open()` got. */
type Opening = Pick<DialogContent, 'component' | 'props' | 'dialog'>

/** The dialogs of one app. */
export interface AppDialogs extends Dialogs {
  readonly ssr: boolean
  /** `host` is the place that opens the dialog itself. On the server only a host can open one. */
  readonly openEntry: <Value>(opening: Opening, options?: DialogOptions, host?: Place) => DialogEntry<DialogContent, Value>
  readonly places: Places
  /** What stands around a dialog with these options, at the width of this moment. */
  readonly presentationOf: (options: DialogOptions) => DialogContent['presentation']
  readonly whileLoadingOf: (options: DialogOptions) => WhileLoading
  /** The address is new already, and the page is still the one before, because the next one is loading. */
  readonly isLeaving: ShallowRef<boolean>
}

export interface DialogsOptions extends Omit<DialogStackOptions<DialogContent>, 'isShown'>, PresentationOptions, SizeOptions {}

const KEY: InjectionKey<AppDialogs> = Symbol('nuxt-dialogs')

/** The apps in this browser page, for calls outside of a component. Stays empty on the server. */
const inPage: AppDialogs[] = []

const isBrowser = () => typeof window !== 'undefined'

const createAppDialogs = ({ ssr = false, onOpen, onClose, ...names }: DialogsOptions): AppDialogs => {
  const places = createPlaces()
  const choose = createPresentations(names)
  const sizeOf = createSizes(names)
  const presentationOf: AppDialogs['presentationOf'] = ({ presentation, presentationProps }) => {
    const chosen = choose(presentation)
    return chosen && { ...chosen, props: presentationProps }
  }
  // Without a component there is no window, so no size either
  const hasWindow = (name: string | false): name is string => name !== false && Boolean(names.presentations?.[name])
  const whileLoadingOf: AppDialogs['whileLoadingOf'] = ({ presentation, whileLoading }) =>
    sizeOf(whileLoading, namesIn(presentation).filter(hasWindow), choose(presentation)?.name)

  // The dialogs of the server open once more in the browser, and only that counts
  const stack = createDialogStack<DialogContent>(ssr ? { isShown } : {
    isShown,
    onOpen,
    onClose: (entry, result) => {
      places.tell(entry, result)
      onClose?.(entry, result)
    }
  })
  const nowhere = createDialogStack<DialogContent>({ ssr: true })
  const isOpen = (entry: object) => stack.entries.some((other) => other === entry)

  const openEntry = <Value>(opening: Opening, options: DialogOptions = {}, host?: Place) => {
    const { dialog, props: ownProps } = opening
    if (ssr && !host) return nowhere.open<Value>({ ...opening, ownProps })

    // First of all: a wrong name is an error, and nothing has changed then
    const presentation = presentationOf(options)
    const whileLoading = whileLoadingOf(options)
    const { mode, anchor, closeOnNavigation } = options

    // Before the dialog opens: with the mode `replace` another one closes first and can move the focus
    const opener = focused()
    const element = readAnchor(anchor)
    const parent = dialogAround(element)

    const old = places.inTheWay(stack.entries, dialog)
    // Otherwise the mode `replace` would also close the dialog below the old one
    const hasReplaced = mode === 'replace' && old.some(({ isTop }) => isTop)
    for (const entry of old) entry.dismiss('replaced')

    // An element in a dialog that is closing will soon be gone
    const isLost = parent !== undefined && !isOpen(parent)

    const entry = stack.open<Value>(
      { ...opening, props: { ...(host ?? places.named(dialog))?.props, ...ownProps }, ownProps, presentation, closeOnNavigation, whileLoading },
      { mode: hasReplaced ? 'stack' : mode, parent: isLost ? undefined : parent }
    )
    setOpener(entry, opener, isOpen)
    if (element && !isLost) setAnchor(entry, element, () => entry.dismiss('unmounted'))
    return entry
  }

  return {
    ssr,
    openEntry,
    open: <C extends Component>(component: C, ...[props, options]: OpenArguments<DialogProps<C>>) =>
      openEntry<DialogValue<C>>({ component, props: props ?? {} }, options).result,
    closeTop: stack.closeTop,
    closeAll: stack.closeAll,
    stack: computed(() => stack.entries),
    places,
    presentationOf,
    whileLoadingOf,
    isLeaving: shallowRef(false)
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
export const createDialogs = ({ ssr = !isBrowser(), ...options }: DialogsOptions = {}) => ({
  install(app: App): void {
    const dialogs = createAppDialogs({ ssr, ...options })
    app.provide(KEY, dialogs)
    if (ssr) return
    inPage.push(dialogs)
    app.onUnmount(() => {
      inPage.splice(inPage.indexOf(dialogs), 1)
    })
  }
})
