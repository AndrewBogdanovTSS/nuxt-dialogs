/**
 * What the text around an example has: the imports that it leaves out, and the names that belong to the app of the
 * reader. The examples themselves are in `generated/`.
 */
import type { DefineComponent } from 'vue'
import type { Surface } from 'vue-hoverboard'
import type { ModuleOptions } from 'vue-hoverboard/nuxt'

type Form = DefineComponent<object, object, object, object, object, object, object, { dismiss: () => void }>
type Window = DefineComponent<{ title: string }>

declare global {
  const defineSurface: typeof import('vue-hoverboard').defineSurface
  const createHoverboard: typeof import('vue-hoverboard').createHoverboard
  const ref: typeof import('vue').ref
  const useTemplateRef: typeof import('vue').useTemplateRef

  const Filters: typeof import('../generated/Filters.vue').default
  const ConfirmDelete: typeof import('../generated/ConfirmDelete.vue').default
  const AddressForm: Form
  const SignIn: Form
  const SpringOffer: Form
  const SizeGuide: Form
  const ToastText: DefineComponent<{ text: string, action?: string }, object, object, object, object, object, object, { resolve: () => void }>
  const restore: () => void
  const MiniCart: DefineComponent<{ items: string[] }>
  const QuickShop: DefineComponent<{ product: string }>
  const save: (sizes: string[]) => void
  const remove: (name: string) => void
  /** With an event and a `v-model`. */
  const ReviewForm: DefineComponent<{ modelValue: string }, object, object, object, object, object, object, {
    'flagged': (reason: string) => void
    'update:modelValue': (text: string) => void
  }>
  const config: { isCompact: boolean }
  const track: (...facts: (string | undefined)[]) => void
  const cartButton: HTMLElement
  const sizeGuide: Surface<object>
  const voucher: Surface<object, string>
  const isGuest: { value: boolean }
  /** A recipe of the playground. */
  const useSurfaceInUrl: (list: Record<string, () => { open: () => Promise<unknown>, close: () => void } | undefined>) => unknown
  /** Another recipe of the playground. */
  const useSurfaceInQuery: <Props extends object>(name: string, read: (value: string) => Props | undefined) => {
    isOpen: import('vue').Ref<boolean>
    props: import('vue').Ref<Props | undefined>
  }
  const products: { id: string, name: string }[]
  const items: string[]
  const product: string

  /** The part of `nuxt.config.ts` that belongs to the module. */
  const defineNuxtConfig: (config: { modules: string[], hoverboard: ModuleOptions }) => unknown
}

declare module 'vue' {
  interface GlobalComponents {
    SurfaceHost: typeof import('vue-hoverboard').SurfaceHost
  }
  /** For the examples that are only a template. */
  interface ComponentCustomProperties {
    menu: Surface
    toggle: () => void
    id: string
  }
}

// `modal`, `panel` and `lg` are not here: the README declares them in an example of its own
declare module 'vue-hoverboard' {
  interface SurfacePresentations { popover: Window, banner: Window, toast: DefineComponent<{ seconds?: number }> }
}
