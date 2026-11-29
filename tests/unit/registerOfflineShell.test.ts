import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Capacitor } from '@capacitor/core'
import { registerOfflineShell } from '../../src/lib/registerOfflineShell'

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: vi.fn(() => false) },
}))
vi.mock('../../src/lib/afterFirstPaint', () => ({
  afterFirstPaint: (callback: () => void) => callback(),
}))

function worker() {
  return Object.assign(new EventTarget(), { postMessage: vi.fn() })
}

function setup(controlled = true) {
  const current = worker()
  const next = worker()
  const registration = Object.assign(new EventTarget(), {
    active: current,
    waiting: null as ReturnType<typeof worker> | null,
    installing: null as ReturnType<typeof worker> | null,
    update: vi.fn().mockResolvedValue(undefined),
  })
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: controlled ? current : null,
    register: vi.fn().mockResolvedValue(registration),
  })
  const browser = Object.assign(new EventTarget(), {
    location: { reload: vi.fn() },
    setInterval,
  })
  const navigator = { onLine: true, serviceWorker }
  vi.stubGlobal('window', browser)
  vi.stubGlobal('navigator', navigator)
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([])
  const changeController = () => {
    serviceWorker.controller = next
    serviceWorker.dispatchEvent(new Event('controllerchange'))
  }
  return {
    registration,
    serviceWorker,
    browser,
    navigator,
    next,
    changeController,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('PROD', true)
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('automatically activates an already downloaded update and reloads only once', async () => {
  const app = setup()
  app.registration.waiting = app.next
  registerOfflineShell()
  await vi.advanceTimersByTimeAsync(0)
  expect(app.next.postMessage).toHaveBeenCalledExactlyOnceWith({
    type: 'ACTIVATE_UPDATE',
  })
  expect(app.browser.location.reload).not.toHaveBeenCalled()
  app.changeController()
  app.changeController()
  expect(app.browser.location.reload).toHaveBeenCalledOnce()
})

it('waits for installation to finish before activating a newly discovered update', async () => {
  const app = setup()
  registerOfflineShell()
  await vi.advanceTimersByTimeAsync(0)
  app.registration.installing = app.next
  app.registration.dispatchEvent(new Event('updatefound'))
  app.next.dispatchEvent(new Event('statechange'))
  expect(app.next.postMessage).not.toHaveBeenCalled()
  app.registration.waiting = app.next
  app.next.dispatchEvent(new Event('statechange'))
  expect(app.next.postMessage).toHaveBeenCalledWith({ type: 'ACTIVATE_UPDATE' })
  app.changeController()
  expect(app.browser.location.reload).toHaveBeenCalledOnce()
})

it('defers activation until reconnection if the app goes offline during installation', async () => {
  const app = setup()
  app.registration.installing = app.next
  registerOfflineShell()
  await vi.advanceTimersByTimeAsync(0)
  app.navigator.onLine = false
  app.registration.waiting = app.next
  app.next.dispatchEvent(new Event('statechange'))
  expect(app.next.postMessage).not.toHaveBeenCalled()
  app.navigator.onLine = true
  app.browser.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(app.next.postMessage).toHaveBeenCalledWith({ type: 'ACTIVATE_UPDATE' })
  expect(app.registration.update).toHaveBeenCalledOnce()
})

it('reloads an update activated by another tab, waiting for connectivity if needed', async () => {
  const app = setup()
  registerOfflineShell()
  await vi.advanceTimersByTimeAsync(0)
  app.navigator.onLine = false
  app.changeController()
  expect(app.browser.location.reload).not.toHaveBeenCalled()
  app.navigator.onLine = true
  app.browser.dispatchEvent(new Event('online'))
  expect(app.browser.location.reload).toHaveBeenCalledOnce()
})

it('does not reload on first installation but reloads on a subsequent update', async () => {
  const app = setup(false)
  registerOfflineShell()
  await vi.advanceTimersByTimeAsync(0)
  app.changeController()
  expect(app.browser.location.reload).not.toHaveBeenCalled()
  app.serviceWorker.controller = worker()
  app.serviceWorker.dispatchEvent(new Event('controllerchange'))
  expect(app.browser.location.reload).toHaveBeenCalledOnce()
})

it.each([false, true])(
  'checks only at startup, including after a failed check: %s',
  async (fails) => {
    const app = setup()
    if (fails)
      app.registration.update.mockRejectedValueOnce(
        new Error('Network unavailable')
      )
    registerOfflineShell()
    await vi.advanceTimersByTimeAsync(0)
    expect(app.registration.update).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    document.dispatchEvent(new Event('visibilitychange'))
    app.navigator.onLine = false
    app.navigator.onLine = true
    app.browser.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(app.serviceWorker.register).toHaveBeenCalledOnce()
    expect(app.registration.update).toHaveBeenCalledOnce()
    expect(app.browser.location.reload).not.toHaveBeenCalled()
  }
)

it('does not start a new check on reconnection after an offline startup', async () => {
  const app = setup()
  app.navigator.onLine = false
  registerOfflineShell()
  app.navigator.onLine = true
  app.browser.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(app.serviceWorker.register).not.toHaveBeenCalled()
  expect(app.registration.update).not.toHaveBeenCalled()
})

it('does not register a web service worker inside the native app', () => {
  const app = setup()
  vi.mocked(Capacitor.isNativePlatform).mockReturnValueOnce(true)
  registerOfflineShell()
  expect(app.serviceWorker.register).not.toHaveBeenCalled()
})
