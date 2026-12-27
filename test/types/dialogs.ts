/**
 * What an app gets from the types of a component. Nothing here runs: `vue-tsc` reads it, against the
 * built package. It fails when a line below stops being true, and when an expected error is missing.
 */
import { defineAsyncComponent, defineComponent, ref } from 'vue'
import type { Component, DefineComponent } from 'vue'
import { defineDialog, useDialogContext, useDialogs } from 'nuxt-dialogs/runtime'
import type { DialogResult } from 'nuxt-dialogs/runtime'
import Address from './components/Address.vue'
import Confirm from './components/Confirm.vue'
import Help from './components/Help.vue'
import Notice from './components/Notice.vue'
import Pick from './components/Pick.vue'
import Quantity from './components/Quantity.vue'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false

/** Compiles only when the dialog resolves with exactly `Value`. */
const resolvesWith = <Value>() => <Actual>(
  _opened: Promise<DialogResult<Actual>>, ..._exact: Equal<Actual, Value> extends true ? [] : [expected: Value]
) => {}

const read = (_value: unknown) => {}

const { open } = useDialogs()

// The value of the event `resolve`, in both styles of `defineEmits`
resolvesWith<boolean>()(defineDialog(Confirm).open({ message: 'Delete?' }))
resolvesWith<number>()(defineDialog(Quantity).open())
resolvesWith<boolean>()(open(Confirm, { message: 'Delete?', danger: true }, { mode: 'replace' }))

// `resolve: []` has no value, and without the event nothing is known about it
resolvesWith<undefined>()(defineDialog(Notice).open())
resolvesWith<unknown>()(defineDialog(Help).open())

// A generic component falls back to the constraint
resolvesWith<{ id: number }>()(defineDialog(Pick).open({ items: [{ id: 1 }] }))

// Lazy components: Vue's own, and the type that Nuxt gives to `Lazy*`
type NuxtLazy<T> = DefineComponent<{ hydrateOnVisible?: IntersectionObserverInit | true }, {}, {}, {}, {}, {}, {}, { hydrated: () => void }> & T
declare const LazyConfirm: NuxtLazy<typeof Confirm>
declare const LazyPick: NuxtLazy<typeof Pick>
resolvesWith<boolean>()(defineDialog(LazyConfirm).open({ message: 'Delete?' }))
resolvesWith<{ id: number }>()(defineDialog(LazyPick).open({ items: [] }))
resolvesWith<boolean>()(defineDialog(defineAsyncComponent(() => import('./components/Confirm.vue'))).open({ message: 'Delete?' }))

// Without a `.vue` file
const Rename = defineComponent({ props: { name: { type: String, required: true } }, emits: { resolve: (_name: string) => true } })
resolvesWith<string>()(defineDialog(Rename).open({ name: 'Home' }))

// A component of an unknown type takes any props
declare const any: Component
resolvesWith<unknown>()(defineDialog(any).open({ whatever: 1 }))
resolvesWith<unknown>()(open(any))

// Props that depend on each other stay so
void defineDialog(Address).open({ kind: 'new' })
void defineDialog(Address).open({ kind: 'edit', id: '1' })
// @ts-expect-error `edit` needs the id
void defineDialog(Address).open({ kind: 'edit' })

// Props: required ones are required, optional ones are not
void defineDialog(Help).open()
void defineDialog(Help).open({}, { mode: 'detached' })
void defineDialog(Help).open(undefined, { mode: 'detached' })
void defineDialog(Confirm).open({ message: 'Delete?', class: 'wide' })
// @ts-expect-error `message` is missing
void defineDialog(Confirm).open()
// @ts-expect-error `message` is missing
void defineDialog(Confirm).open({})
// @ts-expect-error the type is wrong
void defineDialog(Confirm).open({ message: 1 })
// @ts-expect-error there is no such prop
void defineDialog(Confirm).open({ message: 'Delete?', title: 'Sure?' })
// @ts-expect-error the same through useDialogs()
void open(Confirm, { message: 1 })
// @ts-expect-error the answer comes from open(), so this listener would never be asked for it
void defineDialog(Confirm).open({ message: 'Delete?', onResolve: () => {} })

// The value cannot be read until `status` is checked
export const answer = async (): Promise<boolean> => {
  const result = await defineDialog(Confirm).open({ message: 'Delete?' })
  // @ts-expect-error it may be dismissed
  read(result.value)
  if (result.status === 'dismissed') {
    // @ts-expect-error a dismissed dialog has no value
    read(result.value)
    return false
  }
  // @ts-expect-error the value is a boolean
  const wrong: string = result.value
  read(wrong)
  return result.value
}

// The anchor: an element, a ref, a getter, or what an event gives
void defineDialog(Help, { anchor: () => document.querySelector('#help') }).open()
void defineDialog(Help).open({}, { anchor: ref<HTMLElement | null>(null) })
export const onClick = (event: MouseEvent) => defineDialog(Help).open({}, { anchor: event.currentTarget })
// @ts-expect-error a selector is not an element
void defineDialog(Help).open({}, { anchor: '#help' })

// Inside a dialog the value has the type that the component names
const { resolve } = useDialogContext<boolean>()
resolve(true)
// @ts-expect-error the value is a boolean
resolve('yes')

// A typed dialog can go where any dialog is expected, such as the content of the stack
const { stack } = useDialogs()
const confirm = defineDialog(Confirm)
export const isConfirm = () => stack.value.some(({ content }) => content.dialog === confirm)
