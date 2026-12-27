/** The component behind what `defineDialog` returned. A host that shows a closed dialog needs it. */
import type { Component } from 'vue'

const components = new WeakMap<object, Component>()

export const setComponent = (dialog: object, component: Component): void => {
  components.set(dialog, component)
}

export const componentOf = (dialog: object): Component => {
  const component = components.get(dialog)
  if (!component) throw new Error('This is not a dialog. A <DialogHost> takes what defineDialog() returned')
  return component
}
