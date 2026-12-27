/** Runs once before the tests of a playground. They find its address in the environment. */
import process from 'node:process'
import { servePlayground } from './static'

export default async () => {
  const site = await servePlayground()
  process.env.PLAYGROUND_ADDRESS = site.url('')
  return site.close
}
