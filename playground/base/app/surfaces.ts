/** The surfaces that any page can open by name: the names of these exports. They are lazy, because every page loads this file. */
import { LazyColorPicker, LazyDeliveryHelp, LazySizeGuide, LazyVoucherForm } from '#components'

export const colors = defineSurface(LazyColorPicker, { presentation: 'modal', presentationProps: { title: 'Choose a color' } })
export const deliveryHelp = defineSurface(LazyDeliveryHelp, { presentation: 'panel', presentationProps: { title: 'Help' } })
export const sizeGuide = defineSurface(LazySizeGuide, { presentation: false })
export const voucher = defineSurface(LazyVoucherForm, { presentation: 'modal', presentationProps: { title: 'Voucher' } })
