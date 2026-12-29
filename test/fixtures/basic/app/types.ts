/** Nothing here runs: `vue-tsc` checks what a page gets from the auto-imports and from `#components`. */
import { LazyConfirm } from '#components'

const confirm = defineSurface(LazyConfirm)

export const answer = async (): Promise<boolean> => {
  const result = await confirm.open({ message: 'Delete?' })
  // @ts-expect-error it may be dismissed
  void result.value
  if (result.status === 'dismissed') return false
  // @ts-expect-error the value is a boolean
  const wrong: string = result.value
  void wrong
  return result.value
}

// @ts-expect-error `message` is missing
void confirm.open()
// @ts-expect-error the type is wrong
void useSurfaces().open(LazyConfirm, { message: 1 })
// By name: from `app/surfaces.ts`
export const sure = async () => {
  const result = await useSurfaces().open('sure', { message: 'Sure?' }, { presentation: 'panel' })
  // @ts-expect-error the value is a boolean
  if (result.status === 'resolved') result.value.trim()
}
// @ts-expect-error `message` is missing
void useSurfaces().open('sure')
// @ts-expect-error there is no such surface
void useSurfaces().open('unsure', { message: 'Sure?' })
// The names come from the config of the app
void confirm.open({ message: 'Delete?' }, { presentation: 'panel' })
void confirm.open({ message: 'Delete?' }, { presentation: { base: false, lg: 'modal' } })
// @ts-expect-error nobody has registered it
void confirm.open({ message: 'Delete?' }, { presentation: 'drawer' })
// The props of a window come from its component, also behind a `Lazy` name
void confirm.open({ message: 'Delete?' }, { presentation: 'modal', presentationProps: { size: 'lg' } })
void confirm.open({ message: 'Delete?' }, { presentation: 'panel', presentationProps: { side: 'left' } })
// @ts-expect-error no window has such a prop
void confirm.open({ message: 'Delete?' }, { presentationProps: { sise: 'lg' } })
// @ts-expect-error there is no such side
void confirm.open({ message: 'Delete?' }, { presentationProps: { side: 'top' } })
// @ts-expect-error there is no such breakpoint
void confirm.open({ message: 'Delete?' }, { presentation: { base: 'panel', xl: 'modal' } })
void confirm.open({ message: 'Delete?' }, { whileLoading: 'sm' })
void confirm.open({ message: 'Delete?' }, { whileLoading: { minHeight: '10rem' } })
void confirm.open({ message: 'Delete?' }, { presentation: 'panel', whileLoading: 'lg' })
// @ts-expect-error no presentation has such a size
void confirm.open({ message: 'Delete?' }, { whileLoading: 'xl' })
// @ts-expect-error the value is a boolean
useSurfaceContext<boolean>().resolve('yes')

export const listen = () => {
  const { hook } = useNuxtApp()
  hook('surface:open', ({ level, content }) => {
    const isConfirm: boolean = content.surface === confirm
    const text: string = level.toFixed()
    void [isConfirm, text]
  })
  hook('surface:close', (_surface, result) => {
    // @ts-expect-error it may be dismissed
    void result.value
    if (result.status === 'dismissed') void result.reason
  })
}
