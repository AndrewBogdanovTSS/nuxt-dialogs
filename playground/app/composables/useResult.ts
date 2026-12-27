import type { SurfaceResult } from 'vue-hoverboard/runtime'

/** Keeps what `open()` returned, so that the page can show it. */
export const useResult = () => {
  const result = shallowRef<SurfaceResult | 'waiting'>()
  const show = async (answer: Promise<SurfaceResult>) => {
    result.value = 'waiting'
    result.value = await answer
  }
  return { result, show }
}
