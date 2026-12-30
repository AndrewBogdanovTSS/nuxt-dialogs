/** Between the first page and an example, the name of the example grows out of its card, or goes back into it. `growing` is the page of that example. */
export const useGrowing = () => {
  const growing = useState('growing', () => '')
  /** Both pages have to give the name to one element, so that the browser sees one thing in two places. */
  const styleOf = (path: string) => ({ viewTransitionName: growing.value === path ? 'title' : undefined })
  return { growing, styleOf }
}
