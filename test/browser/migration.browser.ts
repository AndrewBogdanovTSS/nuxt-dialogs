/** The adapter of `docs/migration.md`: the calls of `createTemplatePromise` in VueUse, on surfaces. */
import { h, shallowRef } from 'vue'
import { expect, it } from 'vite-plus/test'
import { createTemplatePromise } from '../examples/around/createTemplatePromise'
import { app, click, errors, root, shows, start, until } from './setup'

/** A page with a dialog in the slot, which shows its question. */
const open = (options?: { singleton: boolean }) => {
  const dialog = createTemplatePromise<string, [question: string]>(options)
  let later: (answer: string) => void = () => {}
  const promised = new Promise<string>((resolve) => { later = resolve })
  const isInPage = shallowRef(true)
  start(undefined, {
    page: () => isInPage.value
      ? h(dialog, null, {
          default: ({ args, resolve, reject, isResolving }: Parameters<InstanceType<typeof dialog>['$slots']['default']>[0]) => h('section', [
            h('b', args[0]),
            h('i', String(isResolving)),
            h('button', { class: 'yes', onClick: () => resolve('yes') }),
            h('button', { class: 'later', onClick: () => resolve(promised) }),
            h('button', { class: 'no', onClick: () => reject(new Error('no')) })
          ])
        })
      : null
  })
  return { dialog, isInPage, later }
}

it('shows the slot at its place with the arguments, and `start()` gives the bare answer', async () => {
  const { dialog } = open()
  expect(root.querySelector('section')).toBeNull()
  const answer = dialog.start('Delete?')
  await shows('Delete?')
  expect(root.querySelector('main section')).not.toBeNull()
  click('.yes')
  expect(await answer).toBe('yes')
  await until(() => expect(root.querySelector('section')).toBeNull())
})

it('`start()` throws what `reject()` got', async () => {
  const { dialog } = open()
  const answer = dialog.start('Delete?')
  await shows('Delete?')
  click('.no')
  await expect(answer).rejects.toThrow('no')
  await until(() => expect(root.querySelector('section')).toBeNull())
  expect(errors).toEqual([])
})

it('stays while an answer that is a promise is on its way', async () => {
  const { dialog, later } = open()
  const answer = dialog.start('Delete?')
  await shows('Delete?')
  click('.later')
  await until(() => expect(root.querySelector('i')?.textContent).toBe('true'))
  later('at last')
  expect(await answer).toBe('at last')
  await until(() => expect(root.querySelector('section')).toBeNull())
})

it('shows two that have started, and with `singleton` one with one answer', async () => {
  const { dialog } = open()
  void dialog.start('one')
  void dialog.start('two')
  await shows('one', 'two')
  app.unmount()

  const { dialog: single } = open({ singleton: true })
  const answers = [single.start('one'), single.start('two')]
  await shows('one')
  click('.yes')
  expect(await Promise.all(answers)).toEqual(['yes', 'yes'])
})

it('ends with `undefined` when its page goes, and waits for a page that comes', async () => {
  const { dialog, isInPage } = open()
  const answer = dialog.start('Delete?')
  await shows('Delete?')
  isInPage.value = false
  expect(await answer).toBeUndefined()
  await until(() => expect(root.querySelector('main')?.childElementCount).toBe(0))

  void dialog.start('Later?')
  isInPage.value = true
  await shows('Later?')
  expect(root.querySelector('main section')).not.toBeNull()
})
