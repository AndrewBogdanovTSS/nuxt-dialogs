/** Nothing here runs: `vue-tsc` reads it. It fails when an expected error is missing. */
import { defineSurface, useSurfaces } from 'vue-hoverboard'
import AskName from './components/AskName.vue'

defineSurface(AskName, { presentation: 'modal' })
defineSurface(AskName, { presentation: { base: 'panel', lg: 'modal' }, whileLoading: 'sm' })
// This app names its windows with `true`, so nothing is known about their props
defineSurface(AskName, { presentation: 'modal', presentationProps: { whatever: 1 } })

// @ts-expect-error There is no such presentation
defineSurface(AskName, { presentation: 'sheet' })
// @ts-expect-error There is no such breakpoint
defineSurface(AskName, { presentation: { base: 'panel', xl: 'modal' } })
// @ts-expect-error There is no such size
defineSurface(AskName, { whileLoading: 'huge' })
// @ts-expect-error There is no surface with this name
void useSurfaces().open('cart', { question: 'Who?' })
// @ts-expect-error A name asks for the props of its component too
void useSurfaces().open('quickShop')
// @ts-expect-error A surface asks for the props of its component
void defineSurface(AskName).open()
