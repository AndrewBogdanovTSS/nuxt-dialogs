/** Nothing here runs: `vue-tsc` checks what this app gets, although only the layer below knows the module. */
import { SurfaceHost, LazyConfirm } from '#components'

const confirm = defineSurface(LazyConfirm)

void confirm.open({ message: 'Delete?' }, { presentation: 'modal' })
// @ts-expect-error `message` is missing
void confirm.open()
// @ts-expect-error nobody has registered it
void confirm.open({ message: 'Delete?' }, { presentation: 'drawer' })
// The window of the brand has replaced the one of the shop, and the other one is only in the shop
void confirm.open({ message: 'Delete?' }, { presentationProps: { logo: 'dark', size: 'lg' } })
// @ts-expect-error there is no such logo
void confirm.open({ message: 'Delete?' }, { presentationProps: { logo: 'red' } })
// @ts-expect-error only the window that the brand has replaced has it
void confirm.open({ message: 'Delete?' }, { presentationProps: { columns: 2 } })
// By name: one from the brand, and one that only the shop has
void useSurfaces().open('confirm', { message: 'Delete?' })
void useSurfaces().open('notice')
// @ts-expect-error `message` is missing
void useSurfaces().open('confirm')
// @ts-expect-error no layer has it
void useSurfaces().open('cart')
void SurfaceHost({ surface: confirm })
// @ts-expect-error `surface` is missing
void SurfaceHost({})

export const listen = () => useNuxtApp().hook('surface:open', ({ level }) => {
  // @ts-expect-error the level is a number
  void level.trim()
})
