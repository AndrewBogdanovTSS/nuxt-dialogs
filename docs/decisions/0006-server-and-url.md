---
id: DEC-0006
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - A surface that the server rendered keeps its nodes and its component through hydration and the first opening; enforced by `pnpm evidence`.
  - A host writes to `v-model:open` only when the model differs, and never when the host itself unmounts; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0006: a surface placed in the page can render on the server and follow the URL

## Context

The automatic host mounts in the browser, and `open()` on the server settles with the reason `ssr`.
Three kinds of surfaces need more:

- closed, but in the HTML: the links of a mega menu, for search engines;
- open in the first HTML: a promo banner;
- open because the URL says so: a quick shop at `?product=1`, which a visitor can share, reload and
  leave with the back button.

## Decision

`<SurfaceHost>` stands in the page, so the server renders it. It gets two props:

```vue
<!-- Closed, but in the HTML -->
<SurfaceHost :surface="megaMenu" :props="{ items }" keep-mounted />

<!-- Open while the state of the page says so -->
<SurfaceHost v-model:open="open" :surface="quickShop" :props="{ id }" @result="onResult" />
```

Which host

- A `<SurfaceHost>` renders the surface that it names, and the automatic host renders every other one. All
  share one stack. The slots of a `<SurfaceHost>` go to the component of the surface.
- The module mounts the automatic host after the hydration, and its surfaces go right into `body`. They see
  what the app provides, such as the router, and nothing that a component provides.
- When several hosts name one surface, the one that came last takes it. An open surface stays in its host.
- `props` are the props for the surface, and those that `open()` gets win. The type of `open()` does not
  know the host, so it still asks for each required prop.
- `presentation-props` are the props for the window around the surface. From weak to strong: `defineSurface()`, the
  host, `open()`. They merge one by one, and `undefined` in `open()` takes one away. What `defineSurface()` and
  `open()` give is read once, when the surface opens. Only the host can change an open window.
- In the stack and in the hooks, a surface has all the props it opened with, those of its host too. When
  the host changes them later, the open surface gets the new ones, and the stack keeps the first. The same holds
  for the props of its window.
- When a host unmounts, or `<KeepAlive>` puts its page aside, its open surface is dismissed with the
  reason `unmounted`.

`keep-mounted`

- The closed surface is hidden, not removed. The package sets `display: none` on the root of its
  presentation, or of the surface itself when it has none, so that needs one root element. On the server that
  comes as the attribute `style`, so a presentation with `inheritAttrs: false` has to put it on its root. When it
  does not, the surface can open and stay hidden. In development the browser warns about that.
- It joins the stack when it opens, like any other. When its leave transition has ended, it shows the
  props of its host again. Its window has those of the host too while it is closed, also on the server.
- When its component fails while it is closed, the error goes to the app. The next `open()` tries a new
  component.

`v-model:open`

- The state can come from the query, the hash, a route parameter or a cookie. The package does not
  read the URL itself.
- When the model turns false, as after the back button, the surface is dismissed with the reason
  `close`. An `open()` of the surface turns the model true.
- The event `result` has the result of every surface of the host, also without a model, and also when the
  host goes away.
- When the surface closes by itself, the host sets the model to false, but only if it is still true
  after the navigation. It never does that when the host unmounts. Otherwise a handler that cleans
  the query would start a second navigation on the next page.
- When the app does not accept the false, the surface stays closed until the model changes again.
- When `<KeepAlive>` brings a page back whose model is still true, the surface opens again.
- The surface keeps its last props until its leave transition ends. The query is already empty then.
- With an anchor, a surface that is open from the start opens after the page has mounted: the anchor can
  come later in the page than its host.
- `closeOnNavigation` dismisses only surfaces that opened before the navigation began, so a surface that
  the new page opens stays. So does one that a middleware opens before it sends the user elsewhere: a
  navigation begins before every middleware of the app, and a redirect does not begin a new one. DEC-0008 says
  when it begins in an app without Nuxt.
- `/shop/` and `/shop` are the same path. A static host adds the slash, and Vue Router takes it away with the next
  query.
- The surfaces close when the navigation has ended. One that the app refuses, or that another one
  overtakes, closes nothing.

Both

- There is one instance. A second `open()` dismisses the first with the reason `replaced` and passes
  its props on. With the option `once` (DEC-0003) it opens nothing, and the first stays.
- The presentation has to be one name or `false`. The server does not know the screen width, so with
  names by breakpoint (DEC-0004) the surface renders in the browser only, and only while it is open,
  with a warning in development.
- An anchor (DEC-0005) is read in the browser, after hydration.
- On the server, the host opens its surface in the stack of that request, so everything that reads the
  stack sees the same as in the browser. The hooks fire only in the browser.
- A surface that is open in the HTML has no enter transition: the user sees it already.
- While the code of a lazy surface loads in the browser, the surface stays as the server sent it, and it does
  not count as loading. An `open()` in that time takes effect when the code is there. With `whileLoading`
  (DEC-0007) the window comes in before that, with the content of the server.

## Consequences

- The automatic host stays in the browser. Rendering it on the server would need every surface
  registered by name and its props sent to the browser.
- The state has to be the same on the server and in the browser. A prerendered page was made without the
  query and the cookies of this visitor. Nuxt gives it the query after the hydration, so a model over
  `useRoute()` opens the surface then. State from a cookie the app has to set after the page has mounted.
- A presentation cannot teleport to `body` on the server: Nuxt renders only the target `#teleports`.
- A kept surface adds its content to the HTML of every page it stands on, and its code loads at once. What the user
  typed stays after it closes. A part of a large content can wait with its hydration and its code until the surface
  opens ([how](../presentations.md#a-large-menu)). The content itself cannot: the package updates it when the page has
  hydrated.
- A mega menu that is a modal drawer on a phone is two surfaces: a kept menu, whose links are in the
  HTML, and a drawer that opens in the browser. One surface would need independent components, and the
  server does not render those.
- A modal that is open in the first HTML is visible at once, but blocks the page only after hydration.
- When an open surface fails on the server, the error is logged and the page goes out without the content of
  the surface. When a closed kept one fails, the error goes to the app, and Nuxt answers with its error page.
- A URL with a path of its own, such as `/products/1` over `/products`, works from the parent page with
  `closeOnNavigation: false`. The parent page has to stay mounted.
- While the next page loads, the page before it is still there, and so is its host. The host leaves its
  model alone until the next page has come. Most of the time the host is gone by then. Otherwise a setter
  that keeps the other parameters of the query would write them to the new address.
- A surface that follows the URL and stands outside of the page that changes, such as in a layout, needs
  `closeOnNavigation: false`. Without that, a link from `/a?product=1` to `/b?product=2` closes it, and its
  setter then cleans the new query. With it, the surface shows the second product.
- In an app without pages, a redirect by a middleware does begin a new navigation: the router of Nuxt does
  not say where it came from.
- The helper that ties a surface to a query parameter is a recipe, `useSurfaceInQuery.ts` in the playground, and no export: the
  entry imports only `vue` (DEC-0008), so it would have to get the route and the router from the app. The recipe takes one
  name at a time out of the address, because of two navigations at once the second wins and brings the first name back.
- `test/server.test.ts` covers the HTML, `test/browser/hydration.browser.ts` how the browser takes it over, and
  `test/nuxt` both in a real app. `test/browser/router.browser.ts` does the same with Vue Router alone, and the
  other files in `test/browser` cover the hosts without a router. `test/navigation.test.ts` covers
  `closeOnNavigation`.
