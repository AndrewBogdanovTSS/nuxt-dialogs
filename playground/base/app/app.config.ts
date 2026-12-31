import type { Example } from './chapters'

/** What the pages say about `BaseDialog.vue` and `AppPopover.vue`. A playground that replaces them replaces this too. */
export default defineAppConfig({
  element: '<dialog> with showModal()',
  popover: '<dialog popover>',
  /** The pages that only the other playground has. */
  ownPages: [] as Example[]
})
