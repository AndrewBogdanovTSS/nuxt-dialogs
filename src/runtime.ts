/** The entry `vue-hoverboard/runtime`: what an app calls. It imports only `vue`. */
import { markRaw } from 'vue'
import type { Component } from 'vue'
import { currentSurfaces } from './core/app'
import { setDefinition } from './core/definition'
import { isLoading } from './core/loading'
import type { Surface, SurfaceOptions, SurfaceProps, Surfaces, SurfaceValue } from './core/types'

export { createHoverboard } from './core/app'
export type { HoverboardOptions } from './core/app'
export { useSurfaceContext } from './core/context'
export type { SurfaceContext } from './core/context'
export { SurfaceHost, mountSurfaces } from './core/surface-host'
export type { SurfaceHostProps } from './core/surface-host'
export { beginNavigation, dismissAll, endNavigation, setLeaving } from './core/navigation'
export type { NavigationRoute } from './core/navigation'
export type { SurfaceEntry, SurfaceMode, SurfaceResult, SurfaceStackOptions, DismissReason } from './core/stack'
export type {
  ContentSize, Surface, SurfaceBreakpoints, SurfaceContent, SurfaceOptions, SurfacePresentation, SurfacePresentations, SurfaceProps, Surfaces, SurfaceSizes, SurfaceValue, SizeName,
  PresentationName
} from './core/types'

/**
 * A surface that can be opened from anywhere. Safe at module level: it looks for the app only when it is
 * used, and keeps nothing itself.
 */
export const defineSurface = <C extends Component>(
  component: C, defaults: SurfaceOptions = {}
): Surface<SurfaceProps<C>, SurfaceValue<C>> => {
  const own = () => currentSurfaces().stack.value.filter(({ content }) => content.surface === surface)
  // A `ref` would wrap it otherwise, and a `<SurfaceHost>` would not know it any more
  const surface: Surface<SurfaceProps<C>, SurfaceValue<C>> = markRaw({
    open: (...[props, options]) =>
      currentSurfaces().openEntry<SurfaceValue<C>>({ component, props: props ?? {}, surface }, { ...defaults, ...options }).result,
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
  setDefinition(surface, { component, options: defaults })
  return surface
}

/** The surfaces of this app. In a component, call it in `setup`; the functions work anywhere after that. */
export const useSurfaces = (): Surfaces => {
  const { open, closeTop, closeAll, stack } = currentSurfaces()
  return { open, closeTop, closeAll, stack }
}
