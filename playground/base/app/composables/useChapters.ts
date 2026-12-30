import { chapters } from '../chapters'

/** The chapters with the pages that only this playground has, and the one where the reader is. */
export const useChapters = () => {
  const { ownPages } = useAppConfig()
  /** The chapter of the first page that somebody reads. `ChapterReader.vue` knows it. */
  const reading = useState('reading', () => 'overview')
  const all = chapters.map((chapter) => chapter.id === 'features' ? { ...chapter, pages: [...chapter.pages, ...ownPages] } : chapter)
  const chapterOf = (path: string) => all.find((chapter) => chapter.pages.some((page) => page.to === plainPath(path)))
  return { chapters: all, reading, chapterOf }
}
