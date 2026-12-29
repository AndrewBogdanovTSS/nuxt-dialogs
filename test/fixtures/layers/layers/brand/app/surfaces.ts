/** The brand has its own idea of this one, and takes the others from the shop. */
import { LazyConfirm } from '#components'

export const confirm = defineSurface(LazyConfirm, { presentation: 'modal' })
export const remove = defineSurface(LazyConfirm, { presentation: 'modal' })
