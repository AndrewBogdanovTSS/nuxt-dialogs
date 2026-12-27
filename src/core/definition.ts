/** What `defineSurface` was given. A host needs it to show a closed surface and to open one itself. */
import type { Component } from 'vue'
import type { SurfaceOptions } from './types'

interface Definition {
  readonly component: Component
  readonly options: SurfaceOptions
}

const definitions = new WeakMap<object, Definition>()

export const setDefinition = (surface: object, definition: Definition): void => {
  definitions.set(surface, definition)
}

export const definitionOf = (surface: object): Definition => {
  const definition = definitions.get(surface)
  if (!definition) throw new Error('This is not a surface. A <SurfaceHost> takes what defineSurface() returned')
  return definition
}
