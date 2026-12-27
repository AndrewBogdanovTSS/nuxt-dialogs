import { computed, shallowReactive } from 'vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createSurfaceStack } from '../src/core/stack'

const contentOf = (stack: { entries: readonly { content: string }[] }) => stack.entries.map(({ content }) => content)

/** The result when it is there by now, or `pending`. */
const settled = (result: Promise<unknown>) => Promise.race([result, Promise.resolve('pending')])

describe('rule 1: every open() settles exactly once', () => {
  it('with the value it is resolved with', async () => {
    const entry = createSurfaceStack<string>().open<number>('a')
    entry.resolve(1)
    expect(await entry.result).toEqual({ status: 'resolved', value: 1 })
  })

  it('and ignores everything after the first answer', async () => {
    const onClose = vi.fn()
    const entry = createSurfaceStack<string>({ onClose }).open<number>('a')
    entry.dismiss('user')
    entry.resolve(1)
    entry.dismiss('close')
    expect(await entry.result).toEqual({ status: 'dismissed', reason: 'user' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('when the component throws', async () => {
    const stack = createSurfaceStack<string>()
    const entry = stack.open('a')
    const error = new Error('setup')
    entry.dismiss('error', error)
    expect(await entry.result).toEqual({ status: 'dismissed', reason: 'error', error })
    expect(stack.entries).toEqual([])
  })

  it('when the host unmounts', async () => {
    const entry = createSurfaceStack<string>().open('a')
    entry.dismiss('unmounted')
    expect(await entry.result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  })

  it('on the server, where nothing opens', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const stack = createSurfaceStack<string>({ ssr: true, onOpen, onClose })
    expect(await stack.open('a').result).toEqual({ status: 'dismissed', reason: 'ssr' })
    expect(stack.entries).toEqual([])
    expect(onOpen).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })
})

it('rule 2: an entry joins the stack in open(), and reading never changes the order', () => {
  const stack = createSurfaceStack<string>()
  const rendered = computed(() => contentOf(stack))
  stack.open('a')
  const b = stack.open('b')
  expect(rendered.value).toEqual(['a', 'b'])
  stack.open('c')
  b.dismiss('close')
  expect(rendered.value).toEqual(['a', 'c'])
  stack.open('b')
  expect(rendered.value).toEqual(['a', 'c', 'b'])
})

it('rule 3: a surface leaves by identity, so a lower one can close first', async () => {
  const stack = createSurfaceStack<string>()
  const lower = stack.open('same')
  const upper = stack.open('same')
  lower.dismiss('close')
  expect(stack.entries).toEqual([upper])
  expect(await settled(upper.result)).toBe('pending')
})

it('rule 4: three nested surfaces close one by one from the top', () => {
  const stack = createSurfaceStack<string>()
  for (const content of ['a', 'b', 'c']) stack.open(content)
  stack.closeTop()
  expect(contentOf(stack)).toEqual(['a', 'b'])
  stack.closeTop()
  expect(contentOf(stack)).toEqual(['a'])
  stack.closeTop()
  expect(contentOf(stack)).toEqual([])
})

describe('rule 5: closeTop()', () => {
  it('does nothing and calls nothing when nothing is open', () => {
    const onClose = vi.fn()
    createSurfaceStack<string>({ onClose }).closeTop()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('dismisses with the reason `close`', async () => {
    const stack = createSurfaceStack<string>()
    const { result } = stack.open('a')
    stack.closeTop()
    expect(await result).toEqual({ status: 'dismissed', reason: 'close' })
  })
})

describe('rule 6: closeAll()', () => {
  it('closes from the top down', () => {
    const closed: string[] = []
    const stack = createSurfaceStack<string>({ onClose: ({ content }) => closed.push(content) })
    for (const content of ['a', 'b', 'c']) stack.open(content)
    stack.closeAll()
    expect(closed).toEqual(['c', 'b', 'a'])
    expect(stack.entries).toEqual([])
  })

  it('leaves a surface open that was opened in response', () => {
    const stack = createSurfaceStack<string>({ onClose: ({ content }) => content === 'b' && stack.open('response') })
    stack.open('a')
    stack.open('b')
    stack.closeAll()
    expect(contentOf(stack)).toEqual(['response'])
  })

  it('closes a surface once when closing another one already closed it', () => {
    const closed: string[] = []
    const stack = createSurfaceStack<string>({
      onClose: ({ content }) => {
        closed.push(content)
        if (content === 'b') a.dismiss('unmounted')
      }
    })
    const a = stack.open('a')
    stack.open('b')
    stack.closeAll()
    expect(closed).toEqual(['b', 'a'])
  })
})

it('rule 7: two open() calls in one tick give two entries in call order', async () => {
  const stack = createSurfaceStack<string>()
  const [first, second] = [stack.open<string>('a'), stack.open<string>('b')]
  expect(stack.entries).toEqual([first, second])
  second.resolve('second')
  first.resolve('first')
  expect(await Promise.all([first.result, second.result])).toEqual([
    { status: 'resolved', value: 'first' }, { status: 'resolved', value: 'second' }
  ])
})

it('rule 8: a surface opened before there is a host waits in the stack', async () => {
  const stack = createSurfaceStack<string>()
  const { result } = stack.open('early')
  await new Promise((resolve) => setTimeout(resolve))
  expect(await settled(result)).toBe('pending')
  // The host that mounts now
  expect(computed(() => contentOf(stack)).value).toEqual(['early'])
})

describe('level', () => {
  it('puts a new surface above every open one', () => {
    const stack = createSurfaceStack<string>()
    expect(['a', 'b', 'c'].map((content) => stack.open(content).level)).toEqual([1, 2, 3])
  })

  it('stays the same while the surface is open, and is never shared', () => {
    const stack = createSurfaceStack<string>()
    const a = stack.open('a')
    const b = stack.open('b')
    a.dismiss('close')
    const c = stack.open('c')
    expect([b.level, c.level]).toEqual([2, 3])
  })

  it('starts again when everything is closed', () => {
    const stack = createSurfaceStack<string>()
    stack.open('a').dismiss('close')
    expect(stack.open('b').level).toBe(1)
  })
})

it('keeps the stacks of two apps apart', () => {
  const [one, two] = [createSurfaceStack<string>(), createSurfaceStack<string>()]
  one.open('a')
  expect(two.entries).toEqual([])
  expect(two.open('b').level).toBe(1)
})

it('calls onOpen when the surface is in the stack, and onClose when it has left', async () => {
  const seen: unknown[] = []
  const stack = createSurfaceStack<string>({
    onOpen: ({ content }) => seen.push(['open', content, stack.entries.length]),
    onClose: ({ content }, result) => seen.push(['close', content, stack.entries.length, result])
  })
  stack.open<number>('a').resolve(1)
  expect(seen).toEqual([['open', 'a', 1], ['close', 'a', 0, { status: 'resolved', value: 1 }]])
})

describe('mode `replace`', () => {
  it('dismisses the top surface with the reason `replaced`, and only that one', async () => {
    const stack = createSurfaceStack<string>()
    stack.open('lower')
    const top = stack.open('top')
    stack.open('new', { mode: 'replace' })
    expect(contentOf(stack)).toEqual(['lower', 'new'])
    expect(await top.result).toEqual({ status: 'dismissed', reason: 'replaced' })
  })

  it('closes the old surface before it opens the new one', () => {
    const seen: string[] = []
    const stack = createSurfaceStack<string>({
      onOpen: ({ content }) => seen.push(`open ${content}`),
      onClose: ({ content }) => seen.push(`close ${content}`)
    })
    stack.open('old')
    stack.open('new', { mode: 'replace' })
    expect(seen).toEqual(['open old', 'close old', 'open new'])
  })

  it('opens when there is nothing to replace', () => {
    const stack = createSurfaceStack<string>()
    stack.open('new', { mode: 'replace' })
    expect(contentOf(stack)).toEqual(['new'])
  })

  it('dismisses nothing when the top surface holds the anchor, nor a surface below it', () => {
    const stack = createSurfaceStack<string>()
    stack.open('lower')
    const modal = stack.open('modal')
    stack.open('menu', { mode: 'replace', parent: modal })
    expect(contentOf(stack)).toEqual(['lower', 'modal', 'menu'])
  })

  it('dismisses nothing when the anchor is in a detached surface inside the top one', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    const hint = stack.open('hint', { mode: 'detached', parent: modal })
    stack.open('menu', { mode: 'replace', parent: hint })
    expect(contentOf(stack)).toEqual(['modal', 'hint', 'menu'])
  })

  it('lets the second menu of a modal take the place of the first', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    stack.open('first', { mode: 'replace', parent: modal })
    stack.open('second', { mode: 'replace', parent: modal })
    expect(contentOf(stack)).toEqual(['modal', 'second'])
  })
})

describe('rule 9: a detached surface stays outside the order', () => {
  it('closeTop() closes the surface below it, and nothing when there is none', () => {
    const stack = createSurfaceStack<string>()
    stack.open('modal')
    stack.open('banner', { mode: 'detached' })
    stack.closeTop()
    expect(contentOf(stack)).toEqual(['banner'])
    stack.closeTop()
    expect(contentOf(stack)).toEqual(['banner'])
  })

  it('`replace` takes the surface below it', () => {
    const stack = createSurfaceStack<string>()
    stack.open('modal')
    stack.open('banner', { mode: 'detached' })
    stack.open('new', { mode: 'replace' })
    expect(contentOf(stack)).toEqual(['banner', 'new'])
  })

  it('the surface below it stays at the top and active', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    const banner = stack.open('banner', { mode: 'detached' })
    expect([modal.isTop, modal.isActive]).toEqual([true, true])
    expect([banner.isTop, banner.isActive]).toEqual([false, false])
  })

  it('closeAll() closes it after the stack', () => {
    const closed: string[] = []
    const stack = createSurfaceStack<string>({ onClose: ({ content }) => closed.push(content) })
    stack.open('modal')
    stack.open('banner', { mode: 'detached' })
    stack.open('menu')
    stack.open('hint', { mode: 'detached' })
    stack.closeAll()
    expect(closed).toEqual(['menu', 'modal', 'hint', 'banner'])
  })

  it('it shares the levels, so the later surface is above', () => {
    const stack = createSurfaceStack<string>()
    const levels = [stack.open('modal'), stack.open('banner', { mode: 'detached' }), stack.open('menu')]
    expect(levels.map(({ level }) => level)).toEqual([1, 2, 3])
  })
})

describe('isTop and isActive', () => {
  it('a surface that nobody can see yet leaves the one below active, but closes first', () => {
    const shown = shallowReactive(new Set<unknown>())
    const stack = createSurfaceStack<string>({ isShown: (entry) => shown.has(entry) })
    const lower = stack.open('lower')
    const upper = stack.open('upper')
    const state = computed(() => [lower.isTop, lower.isActive, upper.isTop, upper.isActive])
    expect(state.value).toEqual([false, true, true, true])
    shown.add(upper)
    expect(state.value).toEqual([false, false, true, true])
  })

  it('follow the stack', () => {
    const stack = createSurfaceStack<string>()
    const lower = stack.open('lower')
    const state = computed(() => [lower.isTop, lower.isActive])
    expect(state.value).toEqual([true, true])
    const upper = stack.open('upper')
    expect(state.value).toEqual([false, false])
    upper.dismiss('user')
    expect(state.value).toEqual([true, true])
    lower.dismiss('user')
    expect(state.value).toEqual([false, false])
  })

  it('a modal stays active under a menu inside it, also under a menu of that menu', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    const menu = stack.open('menu', { parent: modal })
    const submenu = stack.open('submenu', { parent: menu })
    expect([modal, menu, submenu].map(({ isTop }) => isTop)).toEqual([false, false, true])
    expect([modal, menu, submenu].map(({ isActive }) => isActive)).toEqual([true, true, true])
  })

  it('a modal is not active when a surface above the menu is not inside it', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    stack.open('menu', { parent: modal })
    const other = stack.open('other')
    expect([modal.isActive, other.isActive]).toEqual([false, true])
  })
})

describe('a listener that throws', () => {
  const failing = () => {
    throw new Error('listener')
  }

  it('does not stop closeAll(), and its error is not lost', () => {
    const later: (() => void)[] = []
    vi.stubGlobal('queueMicrotask', (task: () => void) => later.push(task))
    const stack = createSurfaceStack<string>({ onClose: failing })
    stack.open('a')
    stack.open('b')
    stack.closeAll()
    vi.unstubAllGlobals()
    expect(stack.entries).toEqual([])
    expect(later).toHaveLength(2)
    expect(later[0]).toThrow('listener')
  })

  it('does not keep the opened surface from its caller', () => {
    vi.stubGlobal('queueMicrotask', () => {})
    const stack = createSurfaceStack<string>({ onOpen: failing })
    const entry = stack.open('a')
    vi.unstubAllGlobals()
    expect(stack.entries).toEqual([entry])
  })
})

describe('a surface inside another one', () => {
  it('is dismissed with the reason `unmounted` when that one closes, and so is one inside it', async () => {
    const closed: string[] = []
    const stack = createSurfaceStack<string>({ onClose: ({ content }) => closed.push(content) })
    const modal = stack.open('modal')
    const menu = stack.open('menu', { parent: modal })
    const submenu = stack.open('submenu', { parent: menu })
    stack.open('other')
    modal.dismiss('user')
    expect(contentOf(stack)).toEqual(['other'])
    expect(closed).toEqual(['modal', 'menu', 'submenu'])
    expect(await Promise.all([modal, menu, submenu].map(({ result }) => result))).toEqual([
      { status: 'dismissed', reason: 'user' }, { status: 'dismissed', reason: 'unmounted' }, { status: 'dismissed', reason: 'unmounted' }
    ])
  })

  it('leaves that one open when it closes itself', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    stack.open('menu', { parent: modal }).dismiss('user')
    expect(contentOf(stack)).toEqual(['modal'])
  })

  it('goes with a surface that is replaced, also a detached one', () => {
    const stack = createSurfaceStack<string>()
    const modal = stack.open('modal')
    stack.open('hint', { mode: 'detached', parent: modal })
    stack.open('new', { mode: 'replace' })
    expect(contentOf(stack)).toEqual(['new'])
  })
})
