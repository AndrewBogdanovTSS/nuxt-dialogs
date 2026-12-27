/** Renders the dialogs of a stack and adds no element of its own. */
import {
  computed, defineComponent, h, onBeforeUnmount, onErrorCaptured, provide, shallowRef, Suspense, Teleport, toRef, Transition, vShow,
  watch, withDirectives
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

/** Vue leaves a comment where a component has failed to render. */
const isBlank = (vnode?: VNode) => vnode?.el?.nodeType === Node.COMMENT_NODE

const componentProp = [Object, Function] as PropType<Component>

/**
 * One dialog, from its opening until its leave transition has ended. It stays mounted all that time and
 * is hidden, not removed: so the component keeps its props and its state while it leaves.
 */
const DialogView = defineComponent({
  props: {
    entry: { type: Object as PropType<Entry>, required: true },
    open: { type: Boolean, required: true },
    presentation: componentProp
  },
  emits: {
    /** From now on something of the dialog can be seen. */
    entered: (_entry: Entry) => true,
    /** The leave transition has ended. */
    gone: (_entry: Entry) => true
  },
  setup(props, { emit, slots }) {
    const { places, stack } = currentDialogs()
    /** The dialogs that stand at an element of this one. They render inside it, within its focus trap. */
    const within = computed(() => places.take(stack.value, props.entry))
    const root = shallowRef<Element>()
    let hasMounted = false
    let hasFailed = false
    /** The dialog itself, and what stands around it. The same when nothing does. */
    let inner: VNode | undefined
    let outer: VNode | undefined

    const onDismiss = () => props.entry.dismiss('user')
    provide(CONTEXT, {
      open: toRef(() => props.open),
      isTop: toRef(() => props.entry.isTop),
      isActive: toRef(() => props.entry.isActive),
      level: toRef(() => props.entry.level),
      opener: toRef(() => openerOf(props.entry)),
      anchor: toRef(() => anchorOf(props.entry)),
      resolve: (value) => props.entry.resolve(value),
      dismiss: onDismiss
    })

    const fail = (error: unknown) => {
      hasFailed = true
      props.entry.dismiss('error', error)
      // Nothing is left that could leave with a transition
      if (!props.presentation || isBlank(outer)) emit('gone', props.entry)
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
      const handler = instance?.$.appContext.config.errorHandler
      if (handler) handler(error, instance, info)
      else console.error(error)
      return false
    })

    return (): VNodeChild => {
      const { entry, open, presentation } = props
      const others = () => h(StackHost, { entries: within.value, presentation })
      const content = () => inner = h(entry.content.component, {
        ...entry.content.props,
        onDismiss,
        onResolve: (value: unknown) => entry.resolve(value),
        onVnodeMounted: () => {
          hasMounted = true
        }
      }, slots)
      // A component that failed would fail again while the presentation leaves
      const inside = () => [hasFailed ? null : h(Suspense, null, content), others()]
      const dialog = () => presentation ? h(presentation, { onDismiss }, inside) : content()
      const transition = {
        name: 'dialog',
        appear: true,
        // `v-show` starts the transition, not the mounting
        persisted: true,
        onBeforeEnter: (element: Element) => {
          root.value = element
          setRoot(entry, element)
          emit('entered', entry)
        },
        onAfterLeave: () => emit('gone', entry)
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
    /** What stands around each dialog. */
    presentation: componentProp
  },
  setup(props, { slots }) {
    /** The open dialogs and those that are still leaving, in the order of their opening. */
    const shown = shallowRef<readonly Entry[]>([])
    const entered = new WeakSet<Entry>()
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

    const onEntered = (entry: Entry) => {
      entered.add(entry)
    }
    const onGone = (entry: Entry) => {
      shown.value = shown.value.filter((other) => other !== entry)
    }

    onBeforeUnmount(() => {
      for (const entry of [...props.entries].reverse()) entry.dismiss('unmounted')
    })

    return () => shown.value.map((entry) => h(DialogView, {
      key: keys.get(entry),
      entry,
      open: props.entries.includes(entry),
      presentation: props.presentation,
      onEntered,
      onGone
      // Without slots the dialog is updated only when it changes itself
    }, Object.keys(slots).length > 0 ? slots : undefined))
  }
})
