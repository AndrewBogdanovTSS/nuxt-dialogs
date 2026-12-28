/** The surfaces of each app, and how a call finds its app. */
import { computed, hasInjectionContext, inject, shallowRef } from 'vue'
import type { App, Component, InjectionKey, ShallowRef } from 'vue'
import { readAnchor, setAnchor } from './anchor'
import { definitionOf } from './definition'
import { createSizes, isShown } from './loading'
import type { SizeOptions, WhileLoading } from './loading'
import { focused, setOpener, watchClicks } from './opener'
import { createPlaces } from './places'
import type { Place, Places } from './places'
import { createPresentations, namesIn } from './presentation'
import type { PresentationOptions } from './presentation'
import { surfaceAround } from './roots'
import { createSurfaceStack } from './stack'
import type { SurfaceEntry, SurfaceResult, SurfaceStackOptions } from './stack'
import type { Surface, SurfaceContent, SurfaceName, SurfaceOptions, Surfaces } from './types'

/** What opens. `props` are those that `open()` got. */
type Opening = Pick<SurfaceContent, 'component' | 'props' | 'surface'>

/** The surfaces of one app. */
export interface AppSurfaces extends Surfaces {
  readonly ssr: boolean
  /** `host` is the place that opens the surface itself. On the server only a host can open one. */
  readonly openEntry: <Value>(opening: Opening, options?: SurfaceOptions, host?: Place) => SurfaceEntry<SurfaceContent, Value>
  /** Opens what `defineSurface` returned. */
  readonly openSurface: <Value>(surface: Surface<any, Value>, props?: object, options?: SurfaceOptions) => Promise<SurfaceResult<Value>>
  readonly places: Places
  /** What stands around a surface with these options, at the width of this moment. */
  readonly presentationOf: (options: SurfaceOptions) => SurfaceContent['presentation']
  readonly whileLoadingOf: (options: SurfaceOptions) => WhileLoading
  /** The address is new already, and the page is still the one before, because the next one is loading. */
  readonly isLeaving: ShallowRef<boolean>
}

export interface AppSurfacesOptions extends Omit<SurfaceStackOptions<SurfaceContent>, 'isShown'>, PresentationOptions, SizeOptions {
  /** What `defineSurface` returned, by the name that `useSurfaces().open()` takes (DEC-0009). */
  surfaces?: Readonly<Record<string, Surface>>
}

const KEY: InjectionKey<AppSurfaces> = Symbol('vue-hoverboard')

/** The apps in this browser page, for calls outside of a component. Stays empty on the server. */
const inPage: AppSurfaces[] = []

export const isBrowser = () => typeof window !== 'undefined'

const createAppSurfaces = ({ ssr = false, onOpen, onClose, surfaces = {}, ...names }: AppSurfacesOptions): AppSurfaces => {
  const places = createPlaces()
  const choose = createPresentations(names)
  const sizeOf = createSizes(names)
  const presentationOf: AppSurfaces['presentationOf'] = ({ presentation, presentationProps }) => {
    const chosen = choose(presentation)
    return chosen && { ...chosen, props: presentationProps }
  }
  // Without a component there is no window, so no size either
  const hasWindow = (name: string | false): name is string => name !== false && Boolean(names.presentations?.[name])
  const whileLoadingOf: AppSurfaces['whileLoadingOf'] = ({ presentation, whileLoading }) =>
    sizeOf(whileLoading, namesIn(presentation).filter(hasWindow), choose(presentation)?.name)

  // The surfaces of the server open once more in the browser, and only that counts
  const stack = createSurfaceStack<SurfaceContent>(ssr ? { isShown } : {
    isShown,
    onOpen,
    onClose: (entry, result) => {
      places.tell(entry, result)
      onClose?.(entry, result)
    }
  })
  const nowhere = createSurfaceStack<SurfaceContent>({ ssr: true })
  const nameOf = (surface?: Surface) => (Object.keys(surfaces) as SurfaceName[]).find((name) => surfaces[name] === surface)
  const isOpen = (entry: object) => stack.entries.some((other) => other === entry)

  const openEntry = <Value>(opening: Opening, options: SurfaceOptions = {}, host?: Place) => {
    const { surface, props: ownProps } = opening
    if (ssr && !host) return nowhere.open<Value>({ ...opening, ownProps })

    // First of all: a wrong name is an error, and nothing has changed then
    const presentation = presentationOf(options)
    const whileLoading = whileLoadingOf(options)
    const { mode, anchor, closeOnNavigation, closeOnBack } = options

    // Before the surface opens: with the mode `replace` another one closes first and can move the focus
    const opener = focused()
    const element = readAnchor(anchor)
    const parent = surfaceAround(element)

    const old = places.inTheWay(stack.entries, surface)
    // Otherwise the mode `replace` would also close the surface below the old one
    const hasReplaced = mode === 'replace' && old.some(({ isTop }) => isTop)
    for (const entry of old) entry.dismiss('replaced')

    // An element in a surface that is closing will soon be gone
    const isLost = parent !== undefined && !isOpen(parent)

    const entry = stack.open<Value>(
      { ...opening, name: nameOf(surface), props: { ...(host ?? places.named(surface))?.props, ...ownProps }, ownProps, presentation, closeOnNavigation, closeOnBack, whileLoading },
      { mode: hasReplaced ? 'stack' : mode, parent: isLost ? undefined : parent }
    )
    setOpener(entry, opener, isOpen)
    if (element && !isLost) setAnchor(entry, element, () => entry.dismiss('unmounted'))
    return entry
  }

  const openSurface: AppSurfaces['openSurface'] = <Value>(surface: Surface<any, Value>, props = {}, own?: SurfaceOptions) => {
    const { component, options } = definitionOf(surface)
    return openEntry<Value>({ component, props, surface }, { ...options, ...own }).result
  }

  const open = (what: Component | string, props = {}, options?: SurfaceOptions) => {
    if (typeof what !== 'string') return openEntry({ component: what, props }, options).result
    const surface = surfaces[what]
    if (surface) return openSurface(surface, props, options)
    // There, a call can come without its app, and it opens nothing anyway
    if (ssr) return openEntry({ component: {}, props }).result
    throw new Error(`There is no surface "${what}". Register it under \`surfaces\``)
  }

  return {
    ssr,
    openEntry,
    openSurface,
    // The types of the props and of the answer come from the component or from the name
    open: open as Surfaces['open'],
    closeTop: stack.closeTop,
    closeAll: stack.closeAll,
    stack: computed(() => stack.entries),
    places,
    presentationOf,
    whileLoadingOf,
    isLeaving: shallowRef(false)
  }
}

/** The surfaces of the app that the call belongs to. */
export const currentSurfaces = (): AppSurfaces => {
  const found = (hasInjectionContext() ? inject(KEY, undefined) : undefined) ?? inPage.at(-1)
  if (found) return found
  if (isBrowser()) throw new Error('This app has no surfaces yet. Install them first: app.use(createHoverboard())')
  // On the server nothing opens, so a call that cannot tell its app needs none
  return createAppSurfaces({ ssr: true })
}

/** Gives an app its surfaces, and nothing that shows them. */
export const provideSurfaces = (app: App, options: AppSurfacesOptions): AppSurfaces => {
  const surfaces = createAppSurfaces(options)
  app.provide(KEY, surfaces)
  if (options.ssr) return surfaces
  if (isBrowser()) app.onUnmount(watchClicks())
  inPage.push(surfaces)
  app.onUnmount(() => {
    inPage.splice(inPage.indexOf(surfaces), 1)
  })
  return surfaces
}
