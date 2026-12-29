/** What an app sees: a surface, its options, and the types that come from its component. */
import type { Component, ComputedRef, VNodeProps } from 'vue'
import type { Anchor } from './anchor'
import type { WhileLoading } from './loading'
import type { Presentation } from './presentation'
import type { SurfaceEntry, SurfaceMode, SurfaceResult } from './stack'

/** What a component takes, its events too. A generic component is a function, the others have `new`. */
type ComponentProps<C> =
  C extends (props: infer Props, ...rest: any[]) => any ? Props
    : C extends new (...args: any[]) => { $props: infer Props } ? Props : any

/** `any` when the type of the component says nothing. Keeps props that depend on each other. */
type WithoutOwn<Props> = Props extends unknown ? Omit<Props, keyof VNodeProps | 'onResolve' | 'onDismiss'> : never

/** The props that `open()` takes. The package itself listens to `resolve` and `dismiss`. */
export type SurfaceProps<C> = WithoutOwn<ComponentProps<C>>

/** The value of the event `resolve`: `undefined` when it has none, `unknown` when there is no such event. */
export type SurfaceValue<C> =
  ComponentProps<C> extends { onResolve?: infer Listener }
    ? NonNullable<Listener> extends (...args: infer Args) => any ? Args[0] : unknown
    : unknown

/** The props can be left out when none of them is required. */
export type OpenArguments<Props> =
  {} extends Props ? [props?: Props, options?: SurfaceOptions] : [props: Props, options?: SurfaceOptions]

/**
 * The names that the app has registered, each with the type of its component, or with `true` when its props do not
 * matter. The Nuxt module fills it, and an app without Nuxt does so itself.
 */
export interface SurfacePresentations {}

/** The names of the breakpoints, as keys. Filled like the presentations. */
export interface SurfaceBreakpoints {}

export type PresentationName = 'adaptive' | keyof SurfacePresentations

/** None is required: `defineSurface()`, the host and `open()` give them together. */
type PropsOfWindow<Registered> = Registered extends true ? Record<string, unknown> : Partial<SurfaceProps<Registered>>

/** The props of any registered presentation. It does not follow the name that a surface chooses. */
export type PresentationProps = keyof SurfacePresentations extends never
  ? Record<string, unknown>
  : PropsOfWindow<SurfacePresentations[keyof SurfacePresentations]>

/**
 * One name, or `false` for nothing around the surface: its CSS can follow the width of the screen. Or names
 * by breakpoint: the width at the moment of opening chooses one, and it stays until the surface closes.
 */
export type SurfacePresentation = PresentationName | false
  | ({ base: PresentationName | false } & { [Breakpoint in keyof SurfaceBreakpoints]?: PresentationName | false })

/**
 * The surfaces that `useSurfaces().open()` knows by name: what `defineSurface` returned for each name (DEC-0009). The
 * Nuxt module fills it from `app/surfaces.ts`, and an app without Nuxt does so itself.
 */
export interface NamedSurfaces {}

export type SurfaceName = Extract<keyof NamedSurfaces, string>

/** What a surface takes to open, and its answer. Of anything else, nothing. */
type OpeningOf<S> = S extends { open: (...args: infer Args) => infer Answer } ? { args: Args, answer: Answer } : { args: never, answer: never }

/** For each presentation the names of its sizes, such as `{ modal: 'sm' | 'md' }`. Filled like them too. */
export interface SurfaceSizes {}

export type SizeName = SurfaceSizes[keyof SurfaceSizes]

/** How big the content is going to be: a number of pixels, or a CSS length. */
export interface ContentSize {
  minWidth?: number | string
  minHeight?: number | string
}

export interface SurfaceOptions {
  /** What stands around the surface. `adaptive` by default. */
  presentation?: SurfacePresentation
  /** Props for the presentation, such as a size. Those of `defineSurface()`, of the `<SurfaceHost>` and of `open()` merge. */
  presentationProps?: PresentationProps
  /** How the surface joins the others. `stack` by default. */
  mode?: SurfaceMode
  /**
   * The element that the surface stands at: itself, a ref or a getter. It is read when the surface opens.
   * Without one, the surface opens over the page.
   */
  anchor?: Anchor
  /**
   * Dismisses the surface when the path changes, if it opened before that navigation began. A new query or
   * hash does not count. True by default.
   */
  closeOnNavigation?: boolean
  /**
   * The Back button of the browser closes the surface, and the address stays the same. For that, the surface has
   * an entry of its own in the history while it is open. False by default.
   */
  closeOnBack?: boolean
  /**
   * An `open()` while the surface is open or loading opens nothing, and gives the answer of the open one. Its props
   * and its other options do not count. False by default.
   */
  once?: boolean
  /**
   * What the user sees while the code or the data of the content is loading. `hide` by default: nothing, and
   * then the whole surface. `show`: its window at once, and `useSurfaceContext()` says `isLoading` there. With a
   * size, the window comes in at once too, and an empty element of that size stands in for the content. The
   * name of a size means the one of the presentation that the surface opens in. Without a presentation there
   * is no window to show.
   */
  whileLoading?: 'hide' | 'show' | SizeName | ContentSize
}

/** What a host renders. */
export interface SurfaceContent {
  readonly component: Component
  /** What it opened with: the props that `open()` got, and those of its `<SurfaceHost>` for the others. */
  readonly props: object
  /** Only those that `open()` got. The host can change the others while the surface is open. */
  readonly ownProps: object
  /** What `defineSurface` returned. None when `useSurfaces().open()` opened the component. */
  readonly surface?: Surface
  /** The name that the app has given that surface. */
  readonly name?: SurfaceName
  /** What stands around it. None when it brings its own window. */
  readonly presentation?: Presentation & {
    /** What it opened with, from all three places. */
    readonly props: Readonly<Record<string, unknown>>
    /** The same with other props of the host, which can change them while the surface is open. */
    readonly propsWith: (ofHost?: object) => Record<string, unknown>
  }
  /** False when it stays open on a new path. */
  readonly closeOnNavigation?: boolean
  /** True when it has an entry in the history of the browser. */
  readonly closeOnBack?: boolean
  /** A size and not its name. */
  readonly whileLoading?: WhileLoading
}

declare const TYPES: unique symbol

export interface Surface<Props = any, Value = unknown> {
  /** Never there. A `<SurfaceHost>` reads both types from it: those of `open()` depend on whether a prop is required. */
  readonly [TYPES]?: { props: Props, value: Value }
  /** Options given here win over those of `defineSurface`. */
  // A method and not a property, so that a surface fits where the type of its props is not known
  open(this: void, ...args: OpenArguments<Props>): Promise<SurfaceResult<Value>>
  /** Dismisses it with the reason `close`, each time it is open. */
  readonly close: () => void
  /** Reactive. */
  readonly isOpen: boolean
  /** It is open, and its content is not there yet. Reactive. */
  readonly isLoading: boolean
}

/**
 * What `defineSurface()` gives for a component. An interface, because TypeScript looks into it only when somebody uses
 * it. The surface of a Nuxt app is a global name, and its component can have a prop of that name: the type of the one
 * would need the type of the other otherwise, and both would be `any`.
 */
export interface SurfaceOf<C> extends Surface<SurfaceProps<C>, SurfaceValue<C>> {}

export interface Surfaces {
  /** Opens a component, or a surface by the name that the app has given it. */
  readonly open: {
    <C extends Component>(component: C, ...args: OpenArguments<SurfaceProps<C>>): Promise<SurfaceResult<SurfaceValue<C>>>
    <Name extends SurfaceName>(name: Name, ...args: OpeningOf<NamedSurfaces[Name]>['args']): OpeningOf<NamedSurfaces[Name]>['answer']
  }
  readonly closeTop: () => void
  readonly closeAll: () => void
  /** From the bottom to the top, detached ones too. */
  readonly stack: ComputedRef<readonly SurfaceEntry<SurfaceContent>[]>
}
