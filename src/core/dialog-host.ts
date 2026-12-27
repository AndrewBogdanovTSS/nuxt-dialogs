/** The two hosts of an app: one for each place in the page, and the automatic one for all other dialogs. */
import { computed, defineComponent, h, onActivated, onBeforeUnmount, onDeactivated, onMounted, render, Teleport, warn, watch } from 'vue'
import type { App, PropType, Slots, VNode } from 'vue'
import { currentDialogs } from './app'
import { definitionOf } from './definition'
import { KeptDialog, StackHost } from './host'
import type { Place } from './places'
import { isByWidth } from './presentation'
import type { DialogResult } from './stack'
import type { Dialog } from './types'

export interface DialogHostProps<Props, Value = unknown> {
  /** What `defineDialog` returned. */
  dialog: Dialog<Props, Value>
  /** Props for the dialog. Those that `open()` gets win. */
  props?: Partial<Props>
  /**
   * The closed dialog is hidden and not removed, so its content is in the page and in the HTML of the
   * server. There is one instance: opening it again replaces it.
   */
  keepMounted?: boolean
  /** The model: the state of the page opens and closes the dialog. Use it as `v-model:open`. */
  open?: boolean
  'onUpdate:open'?: (open: boolean) => void
  /** How a dialog of this host ended. */
  onResult?: (result: DialogResult<Value>) => void
}

const Host = defineComponent({
  name: 'DialogHost',
  props: {
    dialog: { type: Object as PropType<Dialog>, required: true },
    props: Object,
    keepMounted: Boolean,
    /** Not false but undefined without a model. */
    open: { type: Boolean, default: undefined }
  },
  emits: {
    'update:open': (_open: boolean) => true,
    result: (_result: DialogResult) => true
  },
  setup(props, { emit, slots }) {
    const { isLeaving, openEntry, places, presentationOf, ssr, stack, whileLoadingOf } = currentDialogs()
    const definition = computed(() => definitionOf(props.dialog))
    const followsWidth = computed(() => isByWidth(definition.value.options.presentation))
    /** The width chooses when the dialog opens, so before that there is nothing to keep. */
    const isKept = computed(() => props.keepMounted && !followsWidth.value)
    if (props.keepMounted && !isKept.value) {
      warn('[nuxt-dialogs] keep-mounted needs one name as the presentation. With names by breakpoint the dialog is in the page only while it is open')
    }
    else if (ssr && props.open && followsWidth.value) {
      warn('[nuxt-dialogs] With names by breakpoint a dialog is not in the HTML of the server, because that does not know the width. It opens in the browser')
    }
    let isAside = false
    const place: Place = {
      get dialog() {
        return props.dialog
      },
      get hasOneInstance() {
        return props.keepMounted || props.open !== undefined
      },
      get props() {
        return props.props
      },
      onResult: (result) => emit('result', result)
    }
    const entries = computed(() => places.take(stack.value, place))

    places.add(place)
    // Of those that waited for this host, only the last one can stay
    if (place.hasOneInstance) for (const entry of entries.value.slice(0, -1)) entry.dismiss('replaced')

    const closeAll = (reason: 'close' | 'unmounted') => {
      for (const entry of [...entries.value].reverse()) entry.dismiss(reason)
    }

    /** Opens the dialog when the model says so and it is not open yet. */
    const follow = () => {
      if (!props.open || entries.value.length > 0) return
      const { component, options } = definition.value
      // The props come from the host, so that they can change while the dialog is open
      const entry = openEntry({ component, props: {}, dialog: props.dialog }, options, place)
      places.claim(entry, place)
    }

    /** Tells the model whether the dialog is open, when that is news. */
    const report = () => {
      const isOpen = entries.value.length > 0
      if (props.open !== undefined && props.open !== isOpen && !isAside && !isLeaving.value) emit('update:open', isOpen)
    }

    // In the first render already, on the server and in the browser. What only the browser knows has to
    // wait for the page: the width, and an anchor, which can also come into the page later than its host.
    if (!definition.value.options.anchor && !followsWidth.value) follow()
    onMounted(() => {
      follow()
      report()
    })
    watch(() => props.open, (isOpen) => {
      if (isOpen) follow()
      else if (isOpen === false) closeAll('close')
    })
    // After the page has rendered, and after the next page has come: by then the model can have changed by
    // itself, or the host is gone. A setter that cleans the query would start a second navigation otherwise.
    watch([() => entries.value.length, isLeaving], report, { flush: 'post' })

    onBeforeUnmount(() => places.remove(place))
    // `<KeepAlive>` takes the page away without an unmount
    onActivated(() => {
      isAside = false
      places.add(place)
      follow()
    })
    onDeactivated(() => {
      isAside = true
      places.remove(place)
      closeAll('unmounted')
    })

    return () => isKept.value
      ? h(KeptDialog, {
          entries: entries.value,
          component: definition.value.component,
          defaults: props.props,
          presentation: presentationOf(definition.value.options),
          whileLoading: whileLoadingOf(definition.value.options)
        }, slots)
      : h(StackHost, { entries: entries.value, defaults: props.props }, slots)
  }
})

/**
 * Renders one dialog at this place in the tree, so the dialog sees what the components around it
 * provide. The slots go to the component of the dialog and can share the state of the page.
 */
// A function in the types only, as Vue does for a generic component: so `props` has to fit the
// dialog, and the event `result` has the type of its value
export const DialogHost = Host as unknown as <Props, Value>(
  props: DialogHostProps<Props, Value>, context?: { slots: Slots }
) => VNode & { __ctx?: { props: DialogHostProps<Props, Value>, slots: Slots } }

/** Renders every dialog that has no `<DialogHost>`. */
export const AutomaticHost = defineComponent({
  setup() {
    const { places, stack } = currentDialogs()
    const entries = computed(() => places.take(stack.value))
    return () => h(StackHost, { entries: entries.value })
  }
})

/**
 * Renders the automatic host for an app that has none in its tree. The dialogs go right into `body`.
 * They see everything that the app provides, but nothing from a component: for that there is `DialogHost`.
 */
export const mountDialogs = (app: App): void => {
  // A component and not the teleport itself: only components get the context of the app
  const host = h(() => h(Teleport, { to: 'body' }, h(AutomaticHost)))
  // The one place that reads something internal of Vue. A second app would not share the plugins of this one.
  host.appContext = app._context
  const nowhere = document.createElement('div')
  render(host, nowhere)
  app.onUnmount(() => render(null, nowhere))
}
