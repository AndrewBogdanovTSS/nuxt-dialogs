/** Every example by its chapter, for the first page and for the navigation. */
export interface Example {
  to: string
  title: string
  /** What the page shows, in one sentence. */
  text: string
}
export interface Chapter {
  /** The place of the chapter on the first page. */
  id: string
  /** What the links to it say. */
  name: string
  title: string
  intro: string
  pages: Example[]
}

export const chapters: Chapter[] = [
  {
    id: 'strategies',
    name: 'Strategies',
    title: 'One form on two screens',
    intro: 'A sheet at the bottom of a narrow screen, and a modal in the middle of a wide one. There are two ways to get there.',
    pages: [
      { to: '/one-component', title: 'One component', text: 'Its CSS follows the width, also while it is open.' },
      { to: '/independent', title: 'Independent', text: 'The width chooses one of two components when the dialog opens, and it stays.' }
    ]
  },
  {
    id: 'presentations',
    name: 'Presentations',
    title: 'What stands around the content',
    intro: 'The package has no styles. Each of these is a component to copy, with the focus, the keys and the role that it needs.',
    pages: [
      { to: '/presentations/adaptive', title: 'Adaptive', text: 'The one around every surface that names no other: a sheet or a modal, by the width.' },
      { to: '/presentations/modal', title: 'Modal', text: 'In the middle of the screen, for something that has to be done first.' },
      { to: '/presentations/alert', title: 'Alert', text: 'A question that wants an answer before something is gone.' },
      { to: '/presentations/panel', title: 'Panel', text: 'A modal at the side of the screen, for something long.' },
      { to: '/presentations/side-panel', title: 'Side panel', text: 'Something to read beside a page that stays usable.' },
      { to: '/presentations/banner', title: 'Banner', text: 'A message that waits until somebody has time for it.' },
      { to: '/presentations/toast', title: 'Toast', text: 'A message that nobody has to answer. It leaves by itself.' },
      { to: '/presentations/popover', title: 'Popover dialog', text: 'A dialog at an element. A click outside dismisses it.' },
      { to: '/presentations/mega-menu', title: 'Mega menu', text: 'The navigation of a shop, for the mouse, the keyboard and a finger.' },
      { to: '/presentations/tooltip', title: 'Tooltip', text: 'A hint for a control, for the mouse and for the keyboard.' },
      { to: '/presentations/none', title: 'None', text: 'A surface that brings its own window.' },
      { to: '/presentations/modal-in-html', title: 'In the first HTML', text: 'The server sends the dialog open, before any script runs.' }
    ]
  },
  {
    id: 'features',
    name: 'Features',
    title: 'What a surface can do',
    intro: 'What happens between the call and the answer: the stack, the history, the server, the errors and the focus.',
    pages: [
      { to: '/features/result', title: 'Result', text: 'A promise that never throws, with a value or with a reason.' },
      { to: '/features/stack', title: 'Stack', text: 'One surface on top of another, or in its place.' },
      { to: '/features/host', title: 'Host', text: 'A place in the page, with a slot and what the page provides.' },
      { to: '/features/context', title: 'Context', text: 'A button deep inside gives the answer itself.' },
      { to: '/features/loading', title: 'Loading', text: 'Wait for the content, or show the window at once.' },
      { to: '/features/error', title: 'Error', text: 'A surface that fails before anybody sees it ends with a reason.' },
      { to: '/features/navigation', title: 'Navigation', text: 'A new path closes what was open before.' },
      { to: '/features/back', title: 'Back button', text: 'It closes the surface, and the address stays the same.' },
      { to: '/features/url', title: 'URL', text: 'An address that opens a surface, to share and to reload.' },
      { to: '/features/server', title: 'Server', text: 'Open or hidden, it is in the HTML of the server.' },
      { to: '/features/layers', title: 'Layers', text: 'A Nuxt layer brings surfaces, and the app replaces them.' },
      { to: '/features/names', title: 'Names', text: 'Any part of the app opens a surface by its name.' },
      { to: '/features/hooks', title: 'Hooks', text: 'Nuxt calls one when a surface opens and one when it closes.' },
      { to: '/features/focus', title: 'Focus', text: 'The cases where the focus gets lost easily.' },
      { to: '/features/skill', title: 'AI Skill', text: 'What an agent reads before it writes a surface for your app.' }
    ]
  },
  {
    id: 'architecture',
    name: 'Architecture',
    title: 'How it works inside',
    intro: 'What the package is made of, what it puts around your component, and what happens in which order.',
    pages: [
      { to: '/architecture/parts', title: 'Parts', text: 'The files of the package, and which one uses which.' },
      { to: '/architecture/wrappers', title: 'Wrappers', text: 'What stands around your component, for each host and presentation.' },
      { to: '/architecture/life', title: 'Life of a surface', text: 'Each step from the call to the end, with its real time.' }
    ]
  }
]
