/** Renders the dialogs of a stack and adds no element of its own. */
import {
  computed, defineComponent, getCurrentInstance, h, onBeforeUnmount, onErrorCaptured, provide, shallowRef, Suspense, Teleport, toRef,
  Transition, vShow, watch, withDirectives
} from 'vue'
import type { Component, PropType, VNode, VNodeChild } from 'vue'
import { anchorOf } from './anchor'
import { currentDialogs } from './app'
import { CONTEXT } from './context'
import { openerOf } from './opener'
import { setRoot } from './roots'
import type { DialogEntry } from './stack'
import type { DialogContent } from './types'

type Entry = DialogEntry<DialogContent>

/** Vue leaves a comment where a component has failed to render. The server has no `Node` to name its type. */
const isBlank = (vnode?: VNode) => vnode?.el?.nodeType === 8

const componentProp = [Object, Function] as PropType<Component>

/** What stands around a dialog. */
const presentationProp = Object as PropType<DialogContent['presentation']>

/**
 * One dialog. It stays mounted until its leave transition has ended, and is hidden, not removed: so the
 * component keeps its props and its state while it leaves.
 */
const DialogView = defineComponent({
  props: {
    component: { type: componentProp, required: true },
    contentProps: { type: Object, required: true },
    /** None while a kept dialog is closed. */
    entry: Object as PropType<Entry>,
    open: { type: Boolean, required: true },
    presentation: presentationProp
  },
  emits: {
    /** From now on something of the dialog can be seen. */
    entered: () => true,
    /** The leave transition has ended. */
    gone: () => true,
    /** Nothing is left of the component. Only a new one can work again. */
    failed: () => true
  },
  setup(props, { emit, slots }) {
    const { places, stack } = currentDialogs()
    /** The dialogs that stand at an element of this one. They render inside it, within its focus trap. */
    const within = computed(() => props.entry ? places.take(stack.value, props.entry) : [])
    const root = shallowRef<Element>()
    watch([root, () => props.entry], ([element, entry]) => {
      if (element && entry) setRoot(entry, element)
    }, { flush: 'sync' })

    let hasMounted = false
    let hasFailed = false
    /** The dialog itself, and what stands around it. The same when nothing does. */
    let inner: VNode | undefined
    let outer: VNode | undefined

    const onShow = (element: Element) => {
      root.value = element
      emit('entered')
    }

    // The server may have rendered the dialog. Only then does a component have an element before its `setup`.
    // Until Vue has taken over that HTML, the dialog has to stay as the server knew it: its code can still
    // be loading while somebody opens it.
    const isHydrating = Boolean(getCurrentInstance()?.vnode.el)
    const fromServer = { ...props }
    const isBoxReady = shallowRef(!isHydrating)
    const isContentReady = shallowRef(!isHydrating)
    const box = computed(() => isBoxReady.value ? props : fromServer)
    const onBoxMounted = ({ el }: VNode) => {
      isBoxReady.value = true
      // The user sees it already, so it has no enter transition
      if (isHydrating && fromServer.open && el instanceof Element) onShow(el)
    }

    const onDismiss = () => props.entry?.dismiss('user')
    provide(CONTEXT, {
      open: toRef(() => box.value.open),
      isTop: toRef(() => box.value.entry?.isTop ?? false),
      isActive: toRef(() => box.value.entry?.isActive ?? false),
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

    // Before the dialog has shown, nobody can answer it. Later the error is one like any other in the
    // app, and the dialog keeps what the user has typed - unless the error has blanked the dialog.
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
      const { open, presentation } = box.value
      const others = () => h(StackHost, { entries: within.value })
      const content = () => inner = h(props.component, {
        ...(isContentReady.value ? props : fromServer).contentProps,
        onDismiss,
        onResolve: (value: unknown) => props.entry?.resolve(value),
        onVnodeMounted: (vnode: VNode) => {
          hasMounted = true
          isContentReady.value = true
          if (!presentation) onBoxMounted(vnode)
        }
      }, slots)
      // A component that failed would fail again while the presentation leaves
      const inside = () => [hasFailed ? null : h(Suspense, null, content), others()]
      const dialog = () => presentation ? h(presentation.component, { ...presentation.props, onDismiss, onVnodeMounted: onBoxMounted }, inside) : content()
      const transition = {
        name: 'dialog',
        appear: !isHydrating,
        // `v-show` starts the transition, not the mounting
        persisted: true,
        onBeforeEnter: onShow,
        onAfterLeave: () => emit('gone')
      }
      return [
        h(Suspense, null, () => h(Transition, transition, () => outer = withDirectives(dialog(), [[vShow, open]]))),
        // Without a presentation there is no slot to put them in
        !presentation && root.value ? h(Teleport, { to: root.value }, others()) : null
      ]
    }
  }
})

/** The slots go to the component of each dialog. */
export const StackHost = defineComponent({
  props: {
    /** From the bottom to the top. */
    entries: { type: Array as PropType<readonly Entry[]>, required: true },
    /** For the props that `open()` did not get. */
    defaults: Object,
  },
  setup(props, { slots }) {
    /** The open dialogs and those that are still leaving, in the order of their opening. */
    const shown = shallowRef<readonly Entry[]>([])
    const entered = new WeakSet<Entry>()
    /** What each dialog had while it was open. The page can take the props away together with the dialog. */
    const lastProps = new WeakMap<Entry, object>()
    /** Not the level: a new dialog can get the one of a dialog that is still leaving. */
    const keys = new WeakMap<Entry, number>()
    let lastKey = 0

    // A closed dialog that never came in has no transition to wait for, such as one that was still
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

    const contentProps = (entry: Entry) => {
      const before = lastProps.get(entry)
      if (before && (!props.defaults || !props.entries.includes(entry))) return before
      const now = { ...props.defaults, ...entry.content.ownProps }
      lastProps.set(entry, now)
      return now
    }

    return () => shown.value.map((entry) => h(DialogView, {
      key: keys.get(entry),
      component: entry.content.component,
      contentProps: contentProps(entry),
      entry,
      open: props.entries.includes(entry),
      presentation: entry.content.presentation,
      onEntered: () => {
        entered.add(entry)
      },
      onGone: () => {
        shown.value = shown.value.filter((other) => other !== entry)
      }
      // Without slots the dialog is updated only when it changes itself
    }, Object.keys(slots).length > 0 ? slots : undefined))
  }
})

/** One dialog that stays mounted while it is closed (DEC-0006). The slots go to its component. */
export const KeptDialog = defineComponent({
  props: {
    /** The open dialogs of this place: one at most. */
    entries: { type: Array as PropType<readonly Entry[]>, required: true },
    /** What the closed dialog shows. */
    component: { type: componentProp, required: true },
    /** For the closed dialog, and for the props that `open()` did not get. */
    defaults: Object,
    /** What stands around the closed dialog. */
    presentation: presentationProp
  },
  setup(props, { slots }) {
    /** The open dialog, or the one that is still leaving. */
    const current = shallowRef<Entry>()
    const attempt = shallowRef(0)
    /** What the dialog had while it was open. The page can take the props away together with the dialog. */
    let lastProps = {}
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
      if (!entry || isOpen) lastProps = { ...props.defaults, ...entry?.content.ownProps }
      return h(DialogView, {
        key: attempt.value,
        component: entry?.content.component ?? props.component,
        contentProps: lastProps,
        entry,
        open: isOpen,
        presentation: entry ? entry.content.presentation : props.presentation,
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
