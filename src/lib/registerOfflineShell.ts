import { Capacitor } from '@capacitor/core'
import { afterFirstPaint } from './afterFirstPaint'

// Native assets already ship in the APK. Do not let a web cache mask an APK update.
export function registerOfflineShell() {
  if (
    !import.meta.env.PROD ||
    Capacitor.isNativePlatform() ||
    !('serviceWorker' in navigator)
  )
    return
  let registration: ServiceWorkerRegistration | undefined
  let controller = navigator.serviceWorker.controller
  let activatingWorker: ServiceWorker | null = null
  let reloadPending = false
  let reloading = false
  const reloadIfReady = () => {
    if (!reloadPending || navigator.onLine === false || reloading) return
    reloading = true
    window.location.reload()
  }
  const activateUpdate = () => {
    const worker = registration?.waiting
    if (!worker || worker === activatingWorker || navigator.onLine === false)
      return
    activatingWorker = worker
    worker.postMessage({ type: 'ACTIVATE_UPDATE' })
  }
  const cacheVisited = () =>
    navigator.serviceWorker.controller?.postMessage({
      type: 'CACHE_VISITED',
      urls: performance.getEntriesByType('resource').map((entry) => entry.name),
    })
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const nextController = navigator.serviceWorker.controller
    // First installation needs no reload. Later changes also update other tabs.
    if (controller && nextController && controller !== nextController)
      reloadPending = true
    controller = nextController
    reloadIfReady()
    cacheVisited()
  })
  const register = async () => {
    if (navigator.onLine === false) return
    try {
      if (!registration) {
        registration = await navigator.serviceWorker.register('/sw.js', {
          updateViaCache: 'none',
        })
        const watchInstall = () => {
          registration?.installing?.addEventListener(
            'statechange',
            activateUpdate
          )
        }
        watchInstall()
        registration.addEventListener('updatefound', watchInstall)
        cacheVisited()
      }
      // Only waiting workers have finished downloading the complete app shell.
      activateUpdate()
      if (registration.active) await registration.update()
      activateUpdate()
    } catch {
      // Unsupported storage or a dropped installation leaves normal online use intact.
    }
  }
  window.addEventListener('online', () => {
    // Finish a downloaded startup update without checking for another release.
    reloadIfReady()
    activateUpdate()
  })
  // Startup and browser refresh each run this once; no background checks.
  afterFirstPaint(() => {
    void register()
  })
}
