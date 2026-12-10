import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useDataScope } from '../sharing/ChildAccessContext'
import { parseChildScope } from '../sharing/scope'
import { offlineRuntime } from './runtime'
import { isOfflineEnabled } from './platform'
import { markStartup } from '../lib/startupPerformance'
import { useConnectivity } from '../hooks/useConnectivity'

const reload = () => window.location.reload()

function deviceSyncMessage(pending: number, syncing: boolean, online: boolean) {
  if (pending)
    return `${pending} ${pending === 1 ? 'change' : 'changes'} saved on this device${syncing ? ' · syncing' : ' · waiting to sync'}`
  return online ? null : 'Offline · Showing saved data'
}

function AccountOfflineBoundary({
  userId,
  children,
}: {
  userId: string
  children: ReactNode
}) {
  const online = useConnectivity()
  const runtime = offlineRuntime(userId)
  const state = useSyncExternalStore(
    runtime.store.subscribe,
    runtime.store.getSnapshot
  )
  const status = useSyncExternalStore(
    runtime.sync.subscribe,
    runtime.sync.getSnapshot
  )
  const error = useSyncExternalStore(runtime.subscribeErrors, runtime.getError)
  useEffect(() => runtime.connect(), [runtime])
  useEffect(() => {
    if (state) markStartup('saved-data-ready')
  }, [state])
  if (!state)
    return (
      <div role="status" className="p-6">
        {error ?? 'Opening saved data…'}
        {error && (
          <button type="button" className="ml-3 underline" onClick={reload}>
            Retry
          </button>
        )}
      </div>
    )
  if (state.revoked)
    return (
      <div role="alert" className="p-6">
        Access to this child has ended. Choose another child after refreshing.
        <button className="ml-3 underline" onClick={reload}>
          Refresh
        </button>
      </div>
    )
  const message =
    error ??
    status.message ??
    state.rejected?.at(-1)?.message ??
    deviceSyncMessage(state.pending.length, status.state === 'syncing', online)
  return (
    <>
      {children}
      {message && (
        <div
          role="status"
          className="fixed left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-2xl bg-white px-3 py-2 text-center text-xs text-purple-950 shadow-md"
          style={{ bottom: 'calc(92px + env(safe-area-inset-bottom, 0px))' }}
        >
          <span>{message}</span>
          {(status.state === 'attention' || status.state === 'waiting') && (
            <button
              type="button"
              className="font-bold underline"
              onClick={runtime.sync.retry}
            >
              Retry
            </button>
          )}
        </div>
      )}
    </>
  )
}

export default function OfflineBoundary({ children }: { children: ReactNode }) {
  const { storageKey, access } = useDataScope()
  if (access?.loading) return <p role="status">Opening your children…</p>
  return storageKey && (isOfflineEnabled() || parseChildScope(storageKey)) ? (
    <AccountOfflineBoundary key={storageKey} userId={storageKey}>
      {children}
    </AccountOfflineBoundary>
  ) : (
    children
  )
}
