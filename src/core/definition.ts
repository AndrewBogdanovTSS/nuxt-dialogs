/** What `defineDialog` was given. A host needs it to show a closed dialog and to open one itself. */
import type { Component } from 'vue'
import type { DialogOptions } from './types'

interface Definition {
  readonly component: Component
  readonly options: DialogOptions
}

const definitions = new WeakMap<object, Definition>()

export const setDefinition = (dialog: object, definition: Definition): void => {
  definitions.set(dialog, definition)
}

export const definitionOf = (dialog: object): Definition => {
  const definition = definitions.get(dialog)
  if (!definition) throw new Error('This is not a dialog. A <DialogHost> takes what defineDialog() returned')
  return definition
}
