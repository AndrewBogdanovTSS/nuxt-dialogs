import { createPage } from '@nuxt/test-utils/e2e'

/** Opens a page of the fixture, and collects what the browser has to complain about. */
export const openPage = async (path: string) => {
  const complaints: string[] = []
  const page = await createPage()
  page.setDefaultTimeout(5000)
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) complaints.push(message.text())
  })
  page.on('pageerror', (error) => complaints.push(String(error)))
  await page.goto(path, { waitUntil: 'hydration' })
  return { page, complaints }
}
