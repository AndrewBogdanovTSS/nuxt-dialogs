/** The surfaces that any page can open by name: the names of these exports. They are lazy, because every page loads this file. */
import { LazyColorPicker, LazyDeliveryHelp, LazySizeGuide, LazyVoucherForm, ToastText } from '#components'

export const colors = defineSurface(LazyColorPicker, { presentation: 'modal', presentationProps: { title: 'Choose a color' } })
export const deliveryHelp = defineSurface(LazyDeliveryHelp, { presentation: 'panel', presentationProps: { title: 'Help' } })
export const sizeGuide = defineSurface(LazySizeGuide, { presentation: false })
/** Its place is in `AppToasts.vue`. Not lazy: a message about a lost connection could not load its code. */
export const toast = defineSurface(ToastText, { presentation: 'toast', mode: 'detached', closeOnNavigation: false })
export const voucher = defineSurface(LazyVoucherForm, { presentation: 'modal', presentationProps: { title: 'Voucher' } })
