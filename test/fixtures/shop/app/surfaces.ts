import { LazyConfirm, LazyNotice } from '#components'

export const confirm = defineSurface(LazyConfirm)
export const remove = defineSurface(LazyConfirm)
export const notice = defineSurface(LazyNotice, { presentation: 'modal' })
