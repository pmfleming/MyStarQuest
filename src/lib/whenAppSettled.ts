import { afterFirstPaint } from './afterFirstPaint'

const ROUTE_READY = 'msq:route-mounted'
const MAX_WAIT_MS = 10_000

const pendingImages = () =>
  [...document.images].filter(
    (image) => !image.complete && image.loading !== 'lazy'
  )

// Offline preparation downloads every code chunk. Hold it back until the first
// screen has mounted and its pictures have arrived, so it never competes with
// them; signed-out pages and slow networks start it after MAX_WAIT_MS anyway.
export function whenAppSettled(callback: () => void) {
  let finished = false
  const cleanups: (() => void)[] = []
  const finish = () => {
    if (finished) return
    finished = true
    cleanups.splice(0).forEach((cleanup) => cleanup())
    afterFirstPaint(callback)
  }
  const deadline = setTimeout(finish, MAX_WAIT_MS)
  cleanups.push(() => clearTimeout(deadline))

  const waitForImages = () => {
    const images = pendingImages()
    if (images.length === 0) return finish()
    let remaining = images.length
    const settle = () => {
      remaining -= 1
      // Pictures added while these loaded (a second batch) are waited for too.
      if (remaining === 0) waitForImages()
    }
    for (const image of images) {
      image.addEventListener('load', settle, { once: true })
      image.addEventListener('error', settle, { once: true })
      cleanups.push(() => {
        image.removeEventListener('load', settle)
        image.removeEventListener('error', settle)
      })
    }
  }
  const afterLoad = () => {
    if (performance.getEntriesByName(ROUTE_READY).length > 0) {
      waitForImages()
      return
    }
    window.addEventListener(ROUTE_READY, waitForImages, { once: true })
    cleanups.push(() => window.removeEventListener(ROUTE_READY, waitForImages))
  }
  if (document.readyState === 'complete') afterLoad()
  else {
    window.addEventListener('load', afterLoad, { once: true })
    cleanups.push(() => window.removeEventListener('load', afterLoad))
  }
}
