/** Renders the surfaces of a stack and adds no element of its own. */
import {
  computed, defineComponent, getCurrentInstance, h, onBeforeUnmount, onErrorCaptured, provide, shallowRef, Suspense, Teleport, toRef,
  Transition, vShow, warn, watch, withDirectives
} from 'vue'
import type { Component, PropType, VNode, VNodeChild } from 'vue'
import { anchorOf } from './anchor'
import { currentSurfaces } from './app'
import { CONTEXT } from './context'
import { loadCode, setProgress } from './loading'
import { openerOf } from './opener'
import { setRoot } from './roots'
import type { SurfaceEntry } from './stack'
import type { ContentSize, SurfaceContent } from './types'

type Entry = SurfaceEntry<SurfaceContent>

/**
 * Vue leaves a comment where a component has failed to render. In development without an error handler the
 * error stops Vue in the middle of its work: then the old element is out of the page, or there is no new one.
 * The server has no `Node` to name the type of a comment.
 */
const isBlank = (vnode?: VNode) => vnode !== undefined && (!vnode.el?.isConnected || vnode.el.nodeType === 8)

const componentProp = [Object, Function] as PropType<Component>

/** Whether the server has hidden the element that begins here. Vue puts comments around it. */
const isHiddenByServer = (node?: Node | null): boolean => node?.nodeType === 8
  ? isHiddenByServer(node.nextSibling)
  : !(node instanceof HTMLElement) || node.style.display === 'none'

/** What stands around a surface. */
const presentationProp = Object as PropType<SurfaceContent['presentation']>

const whileLoadingProp = [String, Object] as PropType<SurfaceContent['whileLoading']>

/** What a `<SurfaceHost>` gives. It can change while the surface is open. */
interface HostDefaults {
  /** For the props that `open()` did not get. */
  readonly defaults?: object
  /** The same for the window around the surface. */
  readonly windowDefaults?: object
}

/** The props of the content and of the window. */
const propsFor = ({ ownProps, presentation }: Pick<SurfaceContent, 'ownProps' | 'presentation'>, { defaults, windowDefaults }: HostDefaults) => ({
  contentProps: { ...defaults, ...ownProps },
  presentationProps: presentation?.propsWith(windowDefaults)
})

const toLength = (length?: number | string) => typeof length === 'number' ? `${length}px` : length

/** Stands in for content that is still loading, so that the window has its size from the start. */
const placeholder = ({ minWidth, minHeight }: ContentSize) =>
  h('div', { style: { minWidth: toLength(minWidth), minHeight: toLength(minHeight) } })

/**
 * One surface. It stays mounted until its leave transition has ended, and is hidden, not removed: so the
 * component keeps its props and its state while it leaves.
 */
const SurfaceView = defineComponent({
  props: {
    component: { type: componentProp, required: true },
    contentProps: { type: Object, required: true },
    /** None while a kept surface is closed. */
    entry: Object as PropType<Entry>,
    open: { type: Boolean, required: true },
    presentation: presentationProp,
    presentationProps: Object,
    whileLoading: whileLoadingProp
  },
  emits: {
    /** From now on something of the surface can be seen. */
    entered: () => true,
    /** The leave transition has ended. */
    gone: () => true,
    /** Nothing is left of the component. Only a new one can work again. */
    failed: () => true
  },
  setup(props, { emit, slots }) {
    const { places, stack } = currentSurfaces()
    /** The surfaces that stand at an element of this one. They render inside it, within its focus trap. */
    const within = computed(() => props.entry ? places.take(stack.value, props.entry) : [])
    const root = shallowRef<Element>()
    watch([root, () => props.entry], ([element, entry]) => {
      if (element && entry) setRoot(entry, element)
    }, { flush: 'sync' })

    let hasMounted = false
    let hasFailed = false
    /** The surface itself, and what stands around it. The same when nothing does. */
    let inner: VNode | undefined
    let outer: VNode | undefined

    loadCode(props.component)
    /** Whether Vue waits for the window, and for the content. With `hide` the window waits for the content. */
    const isBoxPending = shallowRef(false)
    const isContentPending = shallowRef(false)
    const isLoading = computed(() => isBoxPending.value || isContentPending.value)
    /** The window is in the page. While Vue waits, it renders into an element outside of it. */
    const isInPage = shallowRef(false)
    watch([() => props.entry, isInPage, isLoading], ([entry, isShown, isLoading]) => {
      if (entry) setProgress(entry, { isShown, isLoading })
    }, { flush: 'sync', immediate: true })

    const onShow = (element: Element) => {
      root.value = element
      if (isInPage.value) emit('entered')
    }
    const onInPage = () => {
      isBoxPending.value = false
      isInPage.value = true
      if (root.value) emit('entered')
    }

    // The server may have rendered the surface. Only then does a component have an element before its `setup`.
    // Until Vue has taken over that HTML, the surface has to stay as the server knew it: its code can still
    // be loading while somebody opens it.
    const isHydrating = Boolean(getCurrentInstance()?.vnode.el)
    const atFirst = { ...props }
    if (process.env.NODE_ENV !== 'production' && isHydrating && !props.open && !isHiddenByServer(getCurrentInstance()?.vnode.el as Node)) {
      warn('[vue-hoverboard] The server could not hide this closed surface. Its presentation has to put the attribute `style` on its root element')
    }
    const isBoxReady = shallowRef(!isHydrating)
    const isContentReady = shallowRef(!isHydrating)
    const box = computed(() => isBoxReady.value ? props : atFirst)
    const onBoxMounted = ({ el }: VNode) => {
      isBoxReady.value = true
      // The user sees it already, so it has no enter transition
      if (isHydrating && atFirst.open && el instanceof Element) onShow(el)
    }

    const onDismiss = () => props.entry?.dismiss('user')
    provide(CONTEXT, {
      open: toRef(() => box.value.open),
      isTop: toRef(() => box.value.entry?.isTop ?? false),
      isActive: toRef(() => box.value.entry?.isActive ?? false),
      isLoading,
      presentation: toRef(() => props.presentation?.name ?? null),
      level: toRef(() => box.value.entry?.level ?? 0),
      opener: toRef(() => props.entry ? openerOf(props.entry) : null),
      anchor: toRef(() => props.entry ? anchorOf(props.entry) : null),
      resolve: (value) => props.entry?.resolve(value),
      dismiss: onDismiss
    })

    const fail = (error: unknown) => {
      hasFailed = true
      emit('failed')
      props.entry?.dismiss('error', error)
      // Nothing is left that could leave with a transition
      if (!props.presentation || isBlank(outer)) emit('gone')
    }

    // Before the surface has shown, nobody can answer it. Later the error is one like any other in the
    // app, and the surface keeps what the user has typed - unless the error has blanked the surface.
    onErrorCaptured((error, instance, info) => {
      if (hasMounted) {
        queueMicrotask(() => {
          if (isBlank(inner) || isBlank(outer)) fail(error)
        })
        return
      }
      fail(error)
      // Nobody has opened it, so there is no result that could have the error
      if (!props.entry) return
      const handler = instance?.$.appContext.config.errorHandler
      if (handler) handler(error, instance, info)
      else console.error(error)
      return false
    })

    return (): VNodeChild => {
      const { open, presentation, presentationProps, whileLoading } = box.value
      const others = () => h(StackHost, { entries: within.value })
      const content = () => inner = h(props.component, {
        ...(isContentReady.value ? props : atFirst).contentProps,
        onDismiss,
        onResolve: (value: unknown) => props.entry?.resolve(value),
        onVnodeMounted: (vnode: VNode) => {
          hasMounted = true
          isContentReady.value = true
          if (!presentation) onBoxMounted(vnode)
        }
      }, slots)
      const waiting = {
        // Vue reads it once: a kept surface does not change its way while it is there
        suspensible: whileLoading === 'hide',
        onPending: () => {
          isContentPending.value = true
        },
        onResolve: () => {
          isContentPending.value = false
        }
      }
      const fallback = () => typeof whileLoading === 'object' ? placeholder(whileLoading) : null
      // A component that failed would fail again while the presentation leaves
      const inside = () => [hasFailed ? null : h(Suspense, waiting, { default: content, fallback }), others()]
      const surface = () => presentation ? h(presentation.component, { ...presentationProps, onDismiss, onVnodeMounted: onBoxMounted }, inside) : content()
      const transition = {
        name: 'surface',
        appear: !isHydrating,
        // `v-show` starts the transition, not the mounting
        persisted: true,
        onBeforeEnter: onShow,
        onAfterLeave: () => emit('gone')
      }
      return [
        h(Suspense, { onPending: () => { isBoxPending.value = true }, onResolve: onInPage }, () => h(Transition, transition, () => outer = withDirectives(surface(), [[vShow, open]]))),
        // Without a presentation there is no slot to put them in
        !presentation && root.value ? h(Teleport, { to: root.value }, others()) : null
      ]
    }
  }
})

/** The slots go to the component of each surface. */
export const StackHost = defineComponent({
  props: {
    /** From the bottom to the top. */
    entries: { type: Array as PropType<readonly Entry[]>, required: true },
    defaults: Object,
    windowDefaults: Object
  },
  setup(props, { slots }) {
    /** The open surfaces and those that are still leaving, in the order of their opening. */
    const shown = shallowRef<readonly Entry[]>([])
    const entered = new WeakSet<Entry>()
    /** What each surface had while it was open. The page can take the props away together with the surface. */
    const lastProps = new WeakMap<Entry, ReturnType<typeof propsFor> & { isFromHost: boolean }>()
    /** Not the level: a new surface can get the one of a surface that is still leaving. */
    const keys = new WeakMap<Entry, number>()
    let lastKey = 0

    // A closed surface that never came in has no transition to wait for, such as one that was still
    // loading, or one whose root is no element. It goes at once. It is not updated first: Vue would leave
    // the rejection of an async `setup` unhandled then.
    watch(() => props.entries, (entries) => {
      const added = entries.filter((entry) => !keys.has(entry))
      for (const entry of added) keys.set(entry, ++lastKey)
      shown.value = [...shown.value.filter((entry) => entries.includes(entry) || entered.has(entry)), ...added]
    }, { immediate: true })

    onBeforeUnmount(() => {
      for (const entry of [...props.entries].reverse()) entry.dismiss('unmounted')
    })

    const propsOf = (entry: Entry) => {
      const before = lastProps.get(entry)
      const isFromHost = Boolean(props.defaults ?? props.windowDefaults)
      if (before && (!props.entries.includes(entry) || !(isFromHost || before.isFromHost))) return before
      const now = { ...propsFor(entry.content, props), isFromHost }
      lastProps.set(entry, now)
      return now
    }

    return () => shown.value.map((entry) => {
      const { contentProps, presentationProps } = propsOf(entry)
      return h(SurfaceView, {
        key: keys.get(entry),
        component: entry.content.component,
        contentProps,
        entry,
        open: props.entries.includes(entry),
        presentation: entry.content.presentation,
        presentationProps,
        whileLoading: entry.content.whileLoading,
        onEntered: () => {
          entered.add(entry)
        },
        onGone: () => {
          shown.value = shown.value.filter((other) => other !== entry)
        }
        // Without slots the surface is updated only when it changes itself
      }, Object.keys(slots).length > 0 ? slots : undefined)
    })
  }
})

/** One surface that stays mounted while it is closed (DEC-0006). The slots go to its component. */
export const KeptSurface = defineComponent({
  props: {
    /** The open surfaces of this place: one at most. */
    entries: { type: Array as PropType<readonly Entry[]>, required: true },
    /** What the closed surface shows. */
    component: { type: componentProp, required: true },
    /** For the closed surface too. */
    defaults: Object,
    windowDefaults: Object,
    /** What stands around the closed surface. */
    presentation: presentationProp,
    whileLoading: whileLoadingProp
  },
  setup(props, { slots }) {
    /** The open surface, or the one that is still leaving. */
    const current = shallowRef<Entry>()
    const attempt = shallowRef(0)
    /** What the surface had while it was open. The page can take the props away together with the surface. */
    let lastProps: ReturnType<typeof propsFor> | undefined
    let hasEntered = false
    let hasFailed = false

    watch(() => props.entries.at(-1), (entry) => {
      // It loaded while it was open, and nobody has seen it: there is no transition to wait for
      if (!entry && !hasEntered) current.value = undefined
      if (!entry) return
      current.value = entry
      if (hasFailed) attempt.value++
      hasFailed = false
    }, { immediate: true })

    onBeforeUnmount(() => {
      for (const entry of props.entries) entry.dismiss('unmounted')
    })

    return () => {
      const entry = current.value
      const isOpen = entry !== undefined && props.entries.includes(entry)
      const presentation = entry ? entry.content.presentation : props.presentation
      if (!lastProps || !entry || isOpen) lastProps = propsFor({ ownProps: {}, ...entry?.content, presentation }, props)
      return h(SurfaceView, {
        key: attempt.value,
        component: entry?.content.component ?? props.component,
        ...lastProps,
        entry,
        open: isOpen,
        presentation,
        whileLoading: entry ? entry.content.whileLoading : props.whileLoading,
        onEntered: () => {
          hasEntered = true
        },
        onGone: () => {
          hasEntered = false
          current.value = undefined
        },
        onFailed: () => {
          hasFailed = true
        }
      }, slots)
    }
  }
})
