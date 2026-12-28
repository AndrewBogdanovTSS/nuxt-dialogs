---
id: DEC-0010
status: accepted
date: 2026-12-28
supersedes: null
invariants:
  - A step back closes a surface with `closeOnBack`, and neither the address nor the route changes; enforced by `pnpm evidence`.
  - When such a surface has closed, in whatever way, one step back leads to the page before; enforced by `pnpm evidence`.
review_by: 2027-12-28
enforce_owner: Andrii Bohdanov
---

# DEC-0010: The Back button closes a surface that has an entry in the history

## Context

On a phone, people close what covers the page with the Back button or its gesture. The browser then leaves the page, and
what they have typed is lost. A surface that follows the query (DEC-0006) does better, but not every surface should have
an address: nobody sends a link to a filter panel.

A new entry in the history is easy to add and hard to get rid of. The usual mistakes: a step back that does nothing,
because the surface was closed with its own button before. An answer and a navigation right behind it, which a late
`history.back()` undoes. A page that jumps. And a router that takes the step for a navigation.

## Decision

The option `closeOnBack`, off by default. While a surface with it is open, the history has one more entry, with the same
address.

There is one rule: `history.state.hoverboard` is the number of open surfaces with this option. Whenever the two differ,
the package adds entries or goes back, until they agree. All the cases follow from that:

- **A step back** makes the number smaller, so the last surface with the option closes, with the reason `user`. What is
  open above it goes too, except for what is outside of the order, such as a banner.
- **Closed in another way,** the package goes back by itself.
- **The mode `replace`** changes nothing in the history.
- **A step forward** to the entry of a closed surface leads back again. It opens nothing.
- **A reload** keeps the entry, and the surface is gone. The package goes back when the app has started.
- **A navigation** waits until the entries are gone, and only then has its own. A surface that stays open, as with a new
  query or with `closeOnNavigation: false`, gets a new entry after it.

Vue Router would take each of these steps for a navigation to the page that it is on: the guards of the app would run,
and the page would jump to the hash of its address. So `router.listening` is false while the user is on such an entry.
That is a public property, made for micro-frontends. When the user goes over several entries at once, to another page, the
router hears that step again.

The browser itself scrolls on a step back, to where the user was when the surface opened. `history.scrollRestoration` is
`manual` for that time.

### What else was possible

**The event `popstate` before the router gets it.** It worked in a first trial and only there, because the listener of
the trial came before that of the router. Chromium calls them in the order in which they came.

**`CloseWatcher`** needs no entry, and hears the Back button of Android. On a computer it hears the key Escape and not the
Back button of the browser. Only new browsers have it: Chrome 126, Firefox 149 and Safari 27.3. A presentation can use it
beside this option.

**A recipe for the app,** with `onOpen` and `onClose`. The guard that waits, the router that does not listen and the
scrolling make it longer than most apps would get right.

## Consequences

- Without a router the option works too, but the package does not hear of a navigation then. An entry can stay between
  two pages.
- The router of a Nuxt app without pages has no `listening`. The middleware of such an app runs on each step.
- After a step forward to such an entry, the guards of the app run once, with the same address on both sides.
- When a guard throws an error, Vue Router does not say that the navigation has ended. Until the next one, a surface has
  no entry then, and a step back leaves the page.
- Chrome skips an entry that a page has added without a click or a key of the user. A surface that opens by itself does
  not hold the user on the page.
- A server that answers a reload with a redirect, as GitHub Pages does for an address without a slash at the end, makes the
  browser forget the number. When a surface was open at the reload, one step back then stays on the page.
- After a reload with an open surface, `history.scrollRestoration` stays `manual` in an app whose router has no
  `scrollBehavior`. The browser then does not scroll by itself on a step back to that page.
- The package waits up to three seconds for a step of the browser. A step that came after a navigation would undo it.
- Two apps on one page share the number. Only one of them should use the option.
- Safari refuses more than 100 entries within ten seconds. The surface still opens then, without one.
- Nobody has tried the gesture on a real iPhone yet.
- The option costs some 480 bytes, and the limit of the size went from 5400 to 5700.
