/** The entry `nuxt-dialogs/runtime`: what an app calls. It imports only `vue`. */
import { markRaw } from 'vue'
import type { Component } from 'vue'
import { currentDialogs } from './core/app'
import { setDefinition } from './core/definition'
import { isLoading } from './core/loading'
import type { Dialog, DialogOptions, DialogProps, Dialogs, DialogValue } from './core/types'

export { createDialogs } from './core/app'
export type { DialogsOptions } from './core/app'
export { useDialogContext } from './core/context'
export type { DialogContext } from './core/context'
export { DialogHost, mountDialogs } from './core/dialog-host'
export type { DialogHostProps } from './core/dialog-host'
export { beginNavigation, dismissAll, endNavigation, setLeaving } from './core/navigation'
export type { NavigationRoute } from './core/navigation'
export type { DialogEntry, DialogMode, DialogResult, DialogStackOptions, DismissReason } from './core/stack'
export type {
  ContentSize, Dialog, DialogBreakpoints, DialogContent, DialogOptions, DialogPresentation, DialogPresentations, DialogProps, Dialogs, DialogSizes, DialogValue, SizeName,
  PresentationName
} from './core/types'

/**
 * A dialog that can be opened from anywhere. Safe at module level: it looks for the app only when it is
 * used, and keeps nothing itself.
 */
export const defineDialog = <C extends Component>(
  component: C, defaults: DialogOptions = {}
): Dialog<DialogProps<C>, DialogValue<C>> => {
  const own = () => currentDialogs().stack.value.filter(({ content }) => content.dialog === dialog)
  // A `ref` would wrap it otherwise, and a `<DialogHost>` would not know it any more
  const dialog: Dialog<DialogProps<C>, DialogValue<C>> = markRaw({
    open: (...[props, options]) =>
      currentDialogs().openEntry<DialogValue<C>>({ component, props: props ?? {}, dialog }, { ...defaults, ...options }).result,
    close: () => {
      for (const entry of own().reverse()) entry.dismiss('close')
    },
    get isOpen() {
      return own().length > 0
    },
    get isLoading() {
      return own().some(isLoading)
    }
  })
  setDefinition(dialog, { component, options: defaults })
  return dialog
}

/** The dialogs of this app. In a component, call it in `setup`; the functions work anywhere after that. */
export const useDialogs = (): Dialogs => {
  const { open, closeTop, closeAll, stack } = currentDialogs()
  return { open, closeTop, closeAll, stack }
}
