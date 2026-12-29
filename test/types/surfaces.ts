/**
 * What an app gets from the types of a component. Nothing here runs: `vue-tsc` reads it, against the
 * built package. It fails when a line below stops being true, and when an expected error is missing.
 */
import { defineAsyncComponent, defineComponent, h, ref } from 'vue'
import type { Component, DefineComponent } from 'vue'
import { defineSurface, useSurfaceContext, useSurfaces } from 'vue-hoverboard'
import type { SurfaceHostProps, SurfaceOptions, SurfaceResult } from 'vue-hoverboard'
import Address from './components/Address.vue'
import Confirm from './components/Confirm.vue'
import type Exposed from './components/Exposed.vue'
import Help from './components/Help.vue'
import Modal from './components/Modal.vue'
import Notice from './components/Notice.vue'
import type Panel from './components/Panel.vue'
import Pick from './components/Pick.vue'
import Quantity from './components/Quantity.vue'

const named = { confirm: defineSurface(Confirm), quantity: defineSurface(Quantity), address: defineSurface(Address) }
type Named = typeof named
declare module 'vue-hoverboard' {
  interface NamedSurfaces extends Named {}
  interface SurfacePresentations { modal: typeof Modal, panel: typeof Panel, menu: typeof Menu, exposed: typeof Exposed }
}

// A window without a `.vue` file, which opens a surface too
const Menu = defineComponent({
  props: { width: { type: Number, required: true } },
  emits: ['dismiss'],
  setup(props, { slots }) {
    const help = defineSurface(Help, { presentationProps: { title: 'Help' } })
    return () => h('nav', { style: { width: `${props.width}px` }, onClick: () => void help.open() }, slots.default?.())
  }
})

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false

/** Compiles only when the surface resolves with exactly `Value`. */
const resolvesWith = <Value>() => <Actual>(
  _opened: Promise<SurfaceResult<Actual>>, ..._exact: Equal<Actual, Value> extends true ? [] : [expected: Value]
) => {}

const read = (_value: unknown) => {}

const { open } = useSurfaces()

// The value of the event `resolve`, in both styles of `defineEmits`
resolvesWith<boolean>()(defineSurface(Confirm).open({ message: 'Delete?' }))
resolvesWith<number>()(defineSurface(Quantity).open())
resolvesWith<boolean>()(open(Confirm, { message: 'Delete?', danger: true }, { mode: 'replace' }))

// `resolve: []` has no value, and without the event nothing is known about it
resolvesWith<undefined>()(defineSurface(Notice).open())
resolvesWith<unknown>()(defineSurface(Help).open())

// A generic component falls back to the constraint
resolvesWith<{ id: number }>()(defineSurface(Pick).open({ items: [{ id: 1 }] }))

// Lazy components: Vue's own, and the type that Nuxt gives to `Lazy*`
type NuxtLazy<T> = DefineComponent<{ hydrateOnVisible?: IntersectionObserverInit | true }, {}, {}, {}, {}, {}, {}, { hydrated: () => void }> & T
declare const LazyConfirm: NuxtLazy<typeof Confirm>
declare const LazyPick: NuxtLazy<typeof Pick>
resolvesWith<boolean>()(defineSurface(LazyConfirm).open({ message: 'Delete?' }))
resolvesWith<{ id: number }>()(defineSurface(LazyPick).open({ items: [] }))
resolvesWith<boolean>()(defineSurface(defineAsyncComponent(() => import('./components/Confirm.vue'))).open({ message: 'Delete?' }))

// Without a `.vue` file
const Rename = defineComponent({ props: { name: { type: String, required: true } }, emits: { resolve: (_name: string) => true } })
resolvesWith<string>()(defineSurface(Rename).open({ name: 'Home' }))

// A component of an unknown type takes any props
declare const any: Component
resolvesWith<unknown>()(defineSurface(any).open({ whatever: 1 }))
resolvesWith<unknown>()(open(any))

// Props that depend on each other stay so
void defineSurface(Address).open({ kind: 'new' })
void defineSurface(Address).open({ kind: 'edit', id: '1' })
// @ts-expect-error `edit` needs the id
void defineSurface(Address).open({ kind: 'edit' })

// Props: required ones are required, optional ones are not
void defineSurface(Help).open()
void defineSurface(Help).open({}, { mode: 'detached' })
void defineSurface(Help).open(undefined, { mode: 'detached' })
void defineSurface(Confirm).open({ message: 'Delete?', class: 'wide' })
// @ts-expect-error `message` is missing
void defineSurface(Confirm).open()
// @ts-expect-error `message` is missing
void defineSurface(Confirm).open({})
// @ts-expect-error the type is wrong
void defineSurface(Confirm).open({ message: 1 })
// @ts-expect-error there is no such prop
void defineSurface(Confirm).open({ message: 'Delete?', title: 'Sure?' })
// @ts-expect-error the same through useSurfaces()
void open(Confirm, { message: 1 })
// @ts-expect-error the answer comes from open(), so this listener would never be asked for it
void defineSurface(Confirm).open({ message: 'Delete?', onResolve: () => {} })

// By name: the props and the answer of the surface that has it
resolvesWith<boolean>()(open('confirm', { message: 'Delete?' }, { mode: 'replace' }))
resolvesWith<number>()(open('quantity'))
void open('address', { kind: 'new' })
// @ts-expect-error `edit` needs the id
void open('address', { kind: 'edit' })
// @ts-expect-error `message` is missing
void open('confirm')
// @ts-expect-error the type is wrong
void open('confirm', { message: 1 })
// @ts-expect-error nobody has registered it
void open('cart')
export const isConfirmOpen = () => useSurfaces().stack.value.some(({ content }) => content.name === 'confirm')
// @ts-expect-error there is no such name
export const isCartOpen = () => useSurfaces().stack.value.some(({ content }) => content.name === 'cart')

// The value cannot be read until `status` is checked
export const answer = async (): Promise<boolean> => {
  const result = await defineSurface(Confirm).open({ message: 'Delete?' })
  // @ts-expect-error it may be dismissed
  read(result.value)
  if (result.status === 'dismissed') {
    // @ts-expect-error a dismissed surface has no value
    read(result.value)
    return false
  }
  // @ts-expect-error the value is a boolean
  const wrong: string = result.value
  read(wrong)
  return result.value
}

// The props of a window: those of every registered one, and none is required here. Another place can give it
void defineSurface(Help, { presentation: 'modal', presentationProps: { size: 'lg' } }).open({}, { presentationProps: { title: 'Help' } })
void open(Help, {}, { presentation: 'panel', presentationProps: { title: 'Help', side: 'left', class: 'wide' } })
void open('quantity', {}, { presentationProps: { width: 200 } })
void defineSurface(Help).open({}, { presentationProps: { title: undefined } })
export const ofHost: SurfaceHostProps<object>['presentationProps'] = { title: 'Help', size: 'md' }
export const options: SurfaceOptions = { presentationProps: { side: 'right' } }
// @ts-expect-error no window has such a prop
defineSurface(Help, { presentationProps: { tilte: 'Help' } })
// @ts-expect-error there is no such size
defineSurface(Help, { presentationProps: { size: 'huge' } })
// @ts-expect-error no window has such a prop
void defineSurface(Help).open({}, { presentationProps: { tilte: 'Help' } })
// @ts-expect-error the width is a number
void open(Help, {}, { presentationProps: { width: 'wide' } })
// @ts-expect-error no window has such a prop
void open('quantity', {}, { presentationProps: { tilte: 'Help' } })
// @ts-expect-error the package itself listens to it
void defineSurface(Help).open({}, { presentationProps: { title: 'Help', onDismiss: () => {} } })

// The anchor: an element, a ref, a getter, or what an event gives
void defineSurface(Help, { anchor: () => document.querySelector('#help') }).open()
void defineSurface(Help).open({}, { anchor: ref<HTMLElement | null>(null) })
export const onClick = (event: MouseEvent) => defineSurface(Help).open({}, { anchor: event.currentTarget })
// @ts-expect-error a selector is not an element
void defineSurface(Help).open({}, { anchor: '#help' })

// Inside a surface the value has the type that the component names
const { resolve } = useSurfaceContext<boolean>()
resolve(true)
// @ts-expect-error the value is a boolean
resolve('yes')

// Only with `optional` it may be missing
useSurfaceContext().dismiss()
useSurfaceContext({ optional: false }).dismiss()
const surface = useSurfaceContext<boolean>({ optional: true })
surface?.resolve(true)
// @ts-expect-error the value is a boolean
surface?.resolve('yes')
// @ts-expect-error there may be no surface
surface.dismiss()

// A typed surface can go where any surface is expected, such as the content of the stack
const { stack } = useSurfaces()
const confirm = defineSurface(Confirm)
export const isConfirm = () => stack.value.some(({ content }) => content.surface === confirm)
