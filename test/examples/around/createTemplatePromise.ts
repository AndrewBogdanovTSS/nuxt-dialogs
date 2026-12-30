import { defineComponent, h, ref } from 'vue'
import type { SlotsType } from 'vue'
import { defineSurface, SurfaceHost } from 'vue-hoverboard'

interface SlotProps<Return, Args> {
  args: Args
  resolve: (answer: Return | Promise<Return>) => void
  reject: (reason: unknown) => void
  isResolving: boolean
}

/** The function of VueUse with the same calls, on surfaces. `start()` gives `undefined` when nobody has answered. */
export const createTemplatePromise = <Return, Args extends unknown[] = []>({ singleton = false } = {}) => {
  type Slots = SlotsType<{ default: SlotProps<Return, Args> }>

  const Content = defineComponent({
    props: { args: { type: Array, required: true } },
    // A promise, because an answer can be one, and because it can carry the reason of `reject()`
    emits: { resolve: (_answer: Promise<Return>) => true },
    slots: Object as Slots,
    setup(props, { emit, slots }) {
      const isResolving = ref(false)
      const settle = (answer: Promise<Return>) => {
        isResolving.value = true
        const end = () => emit('resolve', answer)
        answer.then(end, end)
      }
      // One element around the slot, which does not change its layout
      return () => h('div', { style: { display: 'contents' } }, slots.default?.({
        args: props.args as Args,
        resolve: (answer) => settle(Promise.resolve(answer)),
        reject: (reason) => settle(Promise.reject(reason)),
        isResolving: isResolving.value
      }))
    }
  })

  // The slot brings its own window, and it closes with its page and not with each new path
  const surface = defineSurface(Content, { presentation: false, closeOnNavigation: false, once: singleton })

  const start = async (...args: Args) => {
    const result = await surface.open({ args })
    return result.status === 'resolved' ? result.value : undefined
  }

  const component = defineComponent({
    slots: Object as Slots,
    setup: (_, { slots }) => () => h(SurfaceHost, { surface }, slots)
  })
  return Object.assign(component, { start })
}
