/** Surfaces that any page can open. On the server every request shares this file, and none of what is open. */
import { defineSurface } from 'vue-hoverboard'
import AskName from './components/AskName.vue'

export const quickShop = defineSurface(AskName, { presentation: 'modal' })
