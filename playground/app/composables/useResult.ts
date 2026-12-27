import type { DialogResult } from 'nuxt-dialogs/runtime'

/** Keeps what `open()` returned, so that the page can show it. */
export const useResult = () => {
  const result = shallowRef<DialogResult | 'waiting'>()
  const show = async (answer: Promise<DialogResult>) => {
    result.value = 'waiting'
    result.value = await answer
  }
  return { result, show }
}
