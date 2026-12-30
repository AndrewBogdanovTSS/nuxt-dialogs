import { chapters } from '../chapters'

/** The chapters with the pages that only this playground has, and the one where the reader is. */
export const useChapters = () => {
  const { ownPages } = useAppConfig()
  /** The chapter of the first page that somebody reads. `ChapterReader.vue` knows it. */
  const reading = useState('reading', () => 'overview')
  const all = chapters.map((chapter) => chapter.id === 'features' ? { ...chapter, pages: [...chapter.pages, ...ownPages] } : chapter)
  /** GitHub Pages puts a slash at the end of each address. */
  const placeOf = (path: string) => {
    const to = path.replace(/(?<=.)\/$/, '')
    for (const chapter of all) {
      const index = chapter.pages.findIndex((page) => page.to === to)
      if (index !== -1) return { chapter, number: index + 1 }
    }
  }
  return { chapters: all, reading, placeOf }
}
