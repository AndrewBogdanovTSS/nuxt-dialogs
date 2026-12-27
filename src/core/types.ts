/** What an app sees: a dialog, its options, and the types that come from its component. */
import type { Component, ComputedRef, VNodeProps } from 'vue'
import type { Anchor } from './anchor'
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

export interface DialogOptions {
  /** How the dialog joins the others. `stack` by default. */
  mode?: DialogMode
  /**
   * The element that the dialog stands at: itself, a ref or a getter. It is read when the dialog opens.
   * Without one, the dialog opens over the page.
   */
  anchor?: Anchor
}

/** What a host renders. */
export interface DialogContent {
  readonly component: Component
  readonly props: object
  /** What `defineDialog` returned. None when `useDialogs().open()` opened the component. */
  readonly dialog?: Dialog
}

export interface Dialog<Props = any, Value = unknown> {
  /** Options given here win over those of `defineDialog`. */
  // A method and not a property, so that a dialog fits where the type of its props is not known
  open(this: void, ...args: OpenArguments<Props>): Promise<DialogResult<Value>>
  /** Dismisses it with the reason `close`, each time it is open. */
  readonly close: () => void
  /** Reactive. */
  readonly isOpen: boolean
}

export interface Dialogs {
  readonly open: <C extends Component>(component: C, ...args: OpenArguments<DialogProps<C>>) => Promise<DialogResult<DialogValue<C>>>
  readonly closeTop: () => void
  readonly closeAll: () => void
  /** From the bottom to the top, detached ones too. */
  readonly stack: ComputedRef<readonly DialogEntry<DialogContent>[]>
}
