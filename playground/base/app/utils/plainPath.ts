/** GitHub Pages puts a slash at the end of each address. */
export const plainPath = (path: string) => path.replace(/(?<=.)\/$/, '')
