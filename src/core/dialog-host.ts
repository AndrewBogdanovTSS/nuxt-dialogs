/** The two hosts of an app: one for each place in the page, and the automatic one for all other dialogs. */
import { computed, defineComponent, h, onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { Component, PropType } from 'vue'
import { currentDialogs } from './app'
import { StackHost } from './host'
import type { Place } from './places'
import type { Dialog } from './types'

/**
 * Renders one dialog at this place in the tree, so the dialog sees what the components around it
 * provide. The slots go to the component of the dialog and can share the state of the page.
 */
export const DialogHost = defineComponent({
  name: 'DialogHost',
  props: {
    /** What `defineDialog` returned. */
    dialog: { type: Object as PropType<Dialog>, required: true }
  },
  setup(props, { slots }) {
    const { places, stack } = currentDialogs()
    const place: Place = {
      get dialog() {
        return props.dialog
      }
    }
    const entries = computed(() => places.take(stack.value, place))

    places.add(place)
    onBeforeUnmount(() => places.remove(place))
    // `<KeepAlive>` takes the page away without an unmount
    onActivated(() => places.add(place))
    onDeactivated(() => {
      places.remove(place)
      for (const entry of [...entries.value].reverse()) entry.dismiss('unmounted')
    })

    return () => h(StackHost, { entries: entries.value }, slots)
  }
})

/** Renders every dialog that has no `<DialogHost>`. */
export const AutomaticHost = defineComponent({
  props: {
    /** What stands around each dialog. */
    presentation: [Object, Function] as PropType<Component>
  },
  setup(props) {
    const { places, stack } = currentDialogs()
    const entries = computed(() => places.take(stack.value))
    return () => h(StackHost, { entries: entries.value, presentation: props.presentation })
  }
})
