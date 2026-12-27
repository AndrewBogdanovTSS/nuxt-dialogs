---
id: DEC-0005
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - A surface is dismissed when its anchor leaves the page or when the surface that holds the anchor closes; enforced by `pnpm evidence`.
  - The mode `replace` never dismisses the surface that holds the anchor; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0005: a surface stands over the page or at an element

## Context

Surfaces take their place in two ways:

- **Over the page**: a modal, a panel, a promo banner.
- **At an element**: a mega menu, a mini-cart, a quick shop, a tooltip.

Often it is the same surface: a mini-cart opens at the cart icon on a wide screen and as a panel on a
narrow one.

## Decision

Over the page is the default. The `anchor` option names the element for the second way:

```ts
// Over the page
defineSurface(AddressForm)

// At an element, also when the code that opens it is far from the header
const miniCart = defineSurface(MiniCart, {
  presentation: 'popover',
  anchor: () => document.querySelector('#cart-icon')
})

// At the element that was clicked
const quickShop = defineSurface(QuickShop, { presentation: 'popover' })
quickShop.open({ productId }, { anchor: event.currentTarget })
```

- `anchor` is an element, a ref or a getter. It is read when the surface opens, and that element stays
  the anchor until the surface closes. When there is no element, the surface opens over the page. An
  element that is not in the page, or that is in a surface that is closing, counts as none.
- An anchor does not change the presentation. The default `adaptive` is a modal (DEC-0007), so a surface
  at an element names its own.
- The package passes the anchor to the presentation and never computes a position. The presentation
  does that with CSS anchor positioning or a library, or ignores the anchor.
- When the anchor leaves the page, or the surface that holds it closes, the anchored surface is
  dismissed with the reason `unmounted`. It also renders inside that surface, unless it has a
  `<SurfaceHost>` of its own (DEC-0007).
- When the top surface holds the anchor, the mode `replace` dismisses nothing. A menu inside a modal does
  not close the modal, nor a surface below it.

## Consequences

- The position does not depend on the presentation strategy of DEC-0004. A mini-cart can be one
  component whose CSS uses the anchor on wide screens only, when one focus rule fits both widths.
  Otherwise it is two components, of which only one reads the anchor.
- A native modal makes everything outside it inert. So a surface that opens from a modal at an element
  outside it, such as the mini-cart, needs `replace`, which closes the modal first.
- The presentation has the anchor, so it can leave a click on it out of "click outside". Otherwise
  that click would close the surface and open it again.
- Hover, delays and the attributes of the trigger, such as `aria-expanded`, belong to the app and to
  the presentation.
- The links of a mega menu are in the HTML that the server sends only when its host keeps it mounted
  (DEC-0006).
- `test/stack.test.ts` and `test/browser/anchor.browser.ts` cover this. The step `playground` checks the
  place of a popover and of a tooltip, with CSS anchor positioning, and that of a popover with `reka-ui`.
