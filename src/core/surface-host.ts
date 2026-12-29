/** The two hosts of an app: one for each place in the page, and the automatic one for all other surfaces. */
import { computed, defineComponent, h, onActivated, onBeforeUnmount, onDeactivated, onMounted, render, Teleport, warn, watch } from 'vue'
import type { App, PropType, Slots, VNode } from 'vue'
import { currentSurfaces } from './app'
import { definitionOf } from './definition'
import { KeptSurface, StackHost } from './host'
import type { Place } from './places'
import { isByWidth } from './presentation'
import type { SurfaceResult } from './stack'
import type { PresentationProps, Surface } from './types'

export interface SurfaceHostProps<Props, Value = unknown> {
  /** What `defineSurface` returned. */
  surface: Surface<Props, Value>
  /** Props for the surface. Those that `open()` gets win. */
  props?: Partial<Props>
  /** Props for its presentation. They win over those of `defineSurface()`, and those that `open()` gets win over them. */
  presentationProps?: PresentationProps
  /**
   * The closed surface is hidden and not removed, so its content is in the page and in the HTML of the
   * server. There is one instance: opening it again replaces it.
   */
  keepMounted?: boolean
  /** The model: the state of the page opens and closes the surface. Use it as `v-model:open`. */
  open?: boolean
  'onUpdate:open'?: (open: boolean) => void
  /** How a surface of this host ended. */
  onResult?: (result: SurfaceResult<Value>) => void
}

const Host = defineComponent({
  name: 'SurfaceHost',
  props: {
    surface: { type: Object as PropType<Surface>, required: true },
    props: Object,
    presentationProps: Object,
    keepMounted: Boolean,
    /** Not false but undefined without a model. */
    open: { type: Boolean, default: undefined }
  },
  emits: {
    'update:open': (_open: boolean) => true,
    result: (_result: SurfaceResult) => true
  },
  setup(props, { emit, slots }) {
    const { isLeaving, openEntry, places, presentationOf, ssr, stack, whileLoadingOf } = currentSurfaces()
    const definition = computed(() => definitionOf(props.surface))
    const followsWidth = computed(() => isByWidth(definition.value.options.presentation))
    /** The width chooses when the surface opens, so before that there is nothing to keep. */
    const isKept = computed(() => props.keepMounted && !followsWidth.value)
    if (process.env.NODE_ENV !== 'production') {
      if (props.keepMounted && !isKept.value) {
        warn('[vue-hoverboard] keep-mounted needs one name as the presentation. With names by breakpoint the surface is in the page only while it is open')
      }
      else if (ssr && props.open && followsWidth.value) {
        warn('[vue-hoverboard] With names by breakpoint a surface is not in the HTML of the server, because that does not know the width. It opens in the browser')
      }
    }
    let isAside = false
    const place: Place = {
      get surface() {
        return props.surface
      },
      get hasOneInstance() {
        return props.keepMounted || props.open !== undefined
      },
      get props() {
        return props.props
      },
      get presentationProps() {
        return props.presentationProps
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

    /** Opens the surface when the model says so and it is not open yet. */
    const follow = () => {
      if (!props.open || entries.value.length > 0) return
      // The props come from the host, so that they can change while the surface is open
      const entry = openEntry({ component: definition.value.component, props: {}, surface: props.surface }, {}, place)
      places.claim(entry, place)
    }

    /** Tells the model whether the surface is open, when that is news. */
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
      ? h(KeptSurface, {
          entries: entries.value,
          component: definition.value.component,
          defaults: props.props,
          windowDefaults: props.presentationProps,
          presentation: presentationOf(definition.value.options),
          whileLoading: whileLoadingOf(definition.value.options)
        }, slots)
      : h(StackHost, { entries: entries.value, defaults: props.props, windowDefaults: props.presentationProps }, slots)
  }
})

/**
 * Renders one surface at this place in the tree, so the surface sees what the components around it
 * provide. The slots go to the component of the surface and can share the state of the page.
 */
// A function in the types only, as Vue does for a generic component: so `props` has to fit the
// surface, and the event `result` has the type of its value
export const SurfaceHost = Host as unknown as <Props, Value>(
  props: SurfaceHostProps<Props, Value>, context?: { slots: Slots }
) => VNode & { __ctx?: { props: SurfaceHostProps<Props, Value>, slots: Slots } }

/** Renders every surface that has no `<SurfaceHost>`. */
export const AutomaticHost = defineComponent({
  setup() {
    const { places, stack } = currentSurfaces()
    const entries = computed(() => places.take(stack.value))
    return () => h(StackHost, { entries: entries.value })
  }
})

/**
 * Renders the automatic host for an app that has none in its tree. The surfaces go right into `body`.
 * They see everything that the app provides, but nothing from a component: for that there is `SurfaceHost`.
 */
export const mountSurfaces = (app: App): void => {
  // A component and not the teleport itself: only components get the context of the app
  const host = h(() => h(Teleport, { to: 'body' }, h(AutomaticHost)))
  // The one place that reads something internal of Vue. A second app would not share the plugins of this one.
  host.appContext = app._context
  const nowhere = document.createElement('div')
  render(host, nowhere)
  app.onUnmount(() => render(null, nowhere))
}
