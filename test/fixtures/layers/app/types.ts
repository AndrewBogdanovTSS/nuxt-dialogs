/** Nothing here runs: `vue-tsc` checks what this app gets, although only the layer below knows the module. */
import { DialogHost, LazyConfirm } from '#components'

const confirm = defineDialog(LazyConfirm)

void confirm.open({ message: 'Delete?' }, { presentation: 'modal' })
// @ts-expect-error `message` is missing
void confirm.open()
// @ts-expect-error nobody has registered it
void confirm.open({ message: 'Delete?' }, { presentation: 'drawer' })
void DialogHost({ dialog: confirm })
// @ts-expect-error `dialog` is missing
void DialogHost({})

export const listen = () => useNuxtApp().hook('dialogs:open', ({ level }) => {
  // @ts-expect-error the level is a number
  void level.trim()
})
