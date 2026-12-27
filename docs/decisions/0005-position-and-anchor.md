---
id: DEC-0005
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - A dialog is dismissed when its anchor leaves the page or when the dialog that holds the anchor closes; enforced by `pnpm evidence`.
  - The mode `replace` never dismisses the dialog that holds the anchor; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0005: a dialog stands over the page or at an element

## Context

Dialogs take their place in two ways:

- **Over the page**: a modal, a panel, a promo banner.
- **At an element**: a mega menu, a mini-cart, a quick shop, a tooltip.

Often it is the same dialog: a mini-cart opens at the cart icon on a wide screen and as a panel on a
narrow one.

## Decision

Over the page is the default. The `anchor` option names the element for the second way:

```ts
// Over the page
defineDialog(AddressForm)

// At an element, also when the code that opens it is far from the header
const miniCart = defineDialog(MiniCart, { anchor: () => document.querySelector('#cart-icon') })

// At the element that was clicked
quickShop.open({ productId }, { anchor: event.currentTarget })
```

- `anchor` is an element, a ref or a getter. It is read when the dialog opens, and that element stays
  the anchor until the dialog closes. When there is no element, the dialog opens over the page.
- The package passes the anchor to the presentation and never computes a position. The presentation
  does that with CSS anchor positioning or a library, or ignores the anchor.
- When the anchor leaves the page, or the dialog that holds it closes, the anchored dialog is
  dismissed with the reason `unmounted`.
- The mode `replace` skips the dialog that holds the anchor. A menu inside a modal does not close the
  modal.

## Consequences

- The position does not depend on the presentation strategy of DEC-0004. A mini-cart can be one
  component whose CSS uses the anchor on wide screens only, or two components of which only one reads
  the anchor.
- The presentation has the anchor, so it can leave a click on it out of "click outside". Otherwise
  that click would close the dialog and open it again.
- Hover, delays and the attributes of the trigger, such as `aria-expanded`, belong to the app and to
  the presentation.
- Nothing opens on the server, so the links of a mega menu are not in the HTML that the server sends.
  An app that needs them there has to render them in the page itself.
- There is no code yet. Until the tests for this exist, `pnpm evidence` passes without checking it.
