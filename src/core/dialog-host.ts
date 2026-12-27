/** The two hosts of an app: one for each place in the page, and the automatic one for all other dialogs. */
import { computed, defineComponent, h, onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { Component, PropType, Slots, VNode } from 'vue'
import { currentDialogs } from './app'
import { componentOf } from './definition'
import { KeptDialog, StackHost } from './host'
import type { Place } from './places'
import type { Dialog } from './types'

export interface DialogHostProps<Props> {
  /** What `defineDialog` returned. */
  dialog: Dialog<Props>
  /** Props for the dialog. Those that `open()` gets win. */
  props?: Partial<Props>
  /**
   * The closed dialog is hidden and not removed, so its content is in the page and in the HTML of the
   * server. There is one instance: opening it again replaces it.
   */
  keepMounted?: boolean
}

const Host = defineComponent({
  name: 'DialogHost',
  props: {
    dialog: { type: Object as PropType<Dialog>, required: true },
    props: Object,
    keepMounted: Boolean
  },
  setup(props, { slots }) {
    const { places, stack } = currentDialogs()
    const place: Place = {
      get dialog() {
        return props.dialog
      },
      get hasOneInstance() {
        return props.keepMounted
      }
    }
    const entries = computed(() => places.take(stack.value, place))

    places.add(place)
    // Of those that waited for this host, only the last one can stay
    if (props.keepMounted) for (const entry of entries.value.slice(0, -1)) entry.dismiss('replaced')

    onBeforeUnmount(() => places.remove(place))
    // `<KeepAlive>` takes the page away without an unmount
    onActivated(() => places.add(place))
    onDeactivated(() => {
      places.remove(place)
      for (const entry of [...entries.value].reverse()) entry.dismiss('unmounted')
    })

    return () => props.keepMounted
      ? h(KeptDialog, { entries: entries.value, component: componentOf(props.dialog), defaults: props.props }, slots)
      : h(StackHost, { entries: entries.value, defaults: props.props }, slots)
  }
})

/**
 * Renders one dialog at this place in the tree, so the dialog sees what the components around it
 * provide. The slots go to the component of the dialog and can share the state of the page.
 */
// A function in the types only, as Vue does for a generic component: so `props` has to fit the dialog
export const DialogHost = Host as unknown as
  <Props>(props: DialogHostProps<Props>, context?: { slots: Slots }) => VNode & { __ctx?: { slots: Slots } }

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
