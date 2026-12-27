/** What an app sees: a dialog, its options, and the types that come from its component. */
import type { Component, ComputedRef, VNodeProps } from 'vue'
import type { Anchor } from './anchor'
import type { WhileLoading } from './loading'
import type { Presentation } from './presentation'
import type { DialogEntry, DialogMode, DialogResult } from './stack'

/** What a component takes, its events too. A generic component is a function, the others have `new`. */
type ComponentProps<C> =
  C extends (props: infer Props, ...rest: any[]) => any ? Props
    : C extends new (...args: any[]) => { $props: infer Props } ? Props : any

/** `any` when the type of the component says nothing. Keeps props that depend on each other. */
type WithoutOwn<Props> = Props extends unknown ? Omit<Props, keyof VNodeProps | 'onResolve' | 'onDismiss'> : never

/** The props that `open()` takes. The package itself listens to `resolve` and `dismiss`. */
export type DialogProps<C> = WithoutOwn<ComponentProps<C>>

/** The value of the event `resolve`: `undefined` when it has none, `unknown` when there is no such event. */
export type DialogValue<C> =
  ComponentProps<C> extends { onResolve?: infer Listener }
    ? NonNullable<Listener> extends (...args: infer Args) => any ? Args[0] : unknown
    : unknown

/** The props can be left out when none of them is required. */
export type OpenArguments<Props> =
  {} extends Props ? [props?: Props, options?: DialogOptions] : [props: Props, options?: DialogOptions]

/** The names that the app has registered, as keys. The Nuxt module fills it. */
export interface DialogPresentations {}

/** The names of the breakpoints, as keys. The Nuxt module fills it. */
export interface DialogBreakpoints {}

export type PresentationName = 'adaptive' | keyof DialogPresentations

/**
 * One name, or `false` for nothing around the dialog: its CSS can follow the width of the screen. Or names
 * by breakpoint: the width at the moment of opening chooses one, and it stays until the dialog closes.
 */
export type DialogPresentation = PresentationName | false
  | ({ base: PresentationName | false } & { [Breakpoint in keyof DialogBreakpoints]?: PresentationName | false })

/** For each presentation the names of its sizes, such as `{ modal: 'sm' | 'md' }`. The Nuxt module fills it. */
export interface DialogSizes {}

export type SizeName = DialogSizes[keyof DialogSizes]

/** How big the content is going to be: a number of pixels, or a CSS length. */
export interface ContentSize {
  minWidth?: number | string
  minHeight?: number | string
}

export interface DialogOptions {
  /** What stands around the dialog. `adaptive` by default. */
  presentation?: DialogPresentation
  /** Props for the presentation, such as a size. */
  presentationProps?: Record<string, unknown>
  /** How the dialog joins the others. `stack` by default. */
  mode?: DialogMode
  /**
   * The element that the dialog stands at: itself, a ref or a getter. It is read when the dialog opens.
   * Without one, the dialog opens over the page.
   */
  anchor?: Anchor
  /**
   * Dismisses the dialog when the path changes, if it opened before that navigation began. A new query or
   * hash does not count. True by default.
   */
  closeOnNavigation?: boolean
  /**
   * What the user sees while the code or the data of the content is loading. `hide` by default: nothing, and
   * then the whole dialog. `show`: its window at once, and `useDialogContext()` says `isLoading` there. With a
   * size, the window comes in at once too, and an empty element of that size stands in for the content. The
   * name of a size means the one of the presentation that the dialog opens in. Without a presentation there
   * is no window to show.
   */
  whileLoading?: 'hide' | 'show' | SizeName | ContentSize
}

/** What a host renders. */
export interface DialogContent {
  readonly component: Component
  /** What it opened with: the props that `open()` got, and those of its `<DialogHost>` for the others. */
  readonly props: object
  /** Only those that `open()` got. The host can change the others while the dialog is open. */
  readonly ownProps: object
  /** What `defineDialog` returned. None when `useDialogs().open()` opened the component. */
  readonly dialog?: Dialog
  /** What stands around it. None when it brings its own window. */
  readonly presentation?: Presentation & { readonly props?: Record<string, unknown> }
  /** False when it stays open on a new path. */
  readonly closeOnNavigation?: boolean
  /** A size and not its name. */
  readonly whileLoading?: WhileLoading
}

export interface Dialog<Props = any, Value = unknown> {
  /** Options given here win over those of `defineDialog`. */
  // A method and not a property, so that a dialog fits where the type of its props is not known
  open(this: void, ...args: OpenArguments<Props>): Promise<DialogResult<Value>>
  /** Dismisses it with the reason `close`, each time it is open. */
  readonly close: () => void
  /** Reactive. */
  readonly isOpen: boolean
  /** It is open, and its content is not there yet. Reactive. */
  readonly isLoading: boolean
}

export interface Dialogs {
  readonly open: <C extends Component>(component: C, ...args: OpenArguments<DialogProps<C>>) => Promise<DialogResult<DialogValue<C>>>
  readonly closeTop: () => void
  readonly closeAll: () => void
  /** From the bottom to the top, detached ones too. */
  readonly stack: ComputedRef<readonly DialogEntry<DialogContent>[]>
}
