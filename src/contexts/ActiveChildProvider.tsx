import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from './ThemeContext'
import {
  ActiveChildContext,
  type ActiveChildContextValue,
} from './ActiveChildContext'

const STORAGE_PREFIX = 'mystarquest:active-child'

type ActiveChildState = {
  id: string | null
  themeId: string | null
  ownerUid: string | null
}
const EMPTY_SELECTION: ActiveChildState = {
  id: null,
  themeId: null,
  ownerUid: null,
}

const isBrowser = typeof window !== 'undefined'

// Hand-checked (not zod) so the validation library stays out of the startup
// bundle. Each field independently falls back to null, as before.
const nullableString = (value: unknown) =>
  typeof value === 'string' ? value : null

const parseStoredState = (value: unknown): ActiveChildState => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return EMPTY_SELECTION
  const stored = value as Record<string, unknown>
  return {
    id: nullableString(stored.id),
    themeId: nullableString(stored.themeId),
    ownerUid: nullableString(stored.ownerUid),
  }
}

const readStoredState = (
  userId: string | undefined | null
): ActiveChildState => {
  if (!userId || !isBrowser) {
    return EMPTY_SELECTION
  }

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}:${userId}`)
    return parseStoredState(JSON.parse(raw ?? '{}'))
  } catch (error) {
    console.warn('Failed to parse stored active child', error)
  }

  return EMPTY_SELECTION
}

export const ActiveChildProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const { user } = useAuth()

  return (
    <ActiveChildStateProvider
      key={user?.uid ?? 'signed-out'}
      userId={user?.uid}
    >
      {children}
    </ActiveChildStateProvider>
  )
}

const ActiveChildStateProvider = ({
  children,
  userId,
}: {
  children: React.ReactNode
  userId: string | undefined
}) => {
  const { setTheme } = useTheme()
  const [state, setState] = useState<ActiveChildState>(() =>
    readStoredState(userId)
  )

  useEffect(() => {
    if (state.themeId) {
      setTheme(state.themeId)
    }
  }, [state.themeId, setTheme])

  const persist = useCallback(
    (next: ActiveChildState) => {
      setState(next)
      if (!userId || !isBrowser) return
      try {
        if (next.id) {
          window.localStorage.setItem(
            `${STORAGE_PREFIX}:${userId}`,
            JSON.stringify(next)
          )
        } else {
          window.localStorage.removeItem(`${STORAGE_PREFIX}:${userId}`)
        }
      } catch (error) {
        console.warn('Unable to persist active child selection', error)
      }
    },
    [userId]
  )

  const setActiveChild = useCallback(
    (next: { id: string; themeId: string; ownerUid?: string }) => {
      setState((previous) => {
        const ownerUid = next.ownerUid ?? userId ?? null
        if (
          previous.id === next.id &&
          previous.themeId === next.themeId &&
          previous.ownerUid === ownerUid
        )
          return previous
        const value = { id: next.id, themeId: next.themeId, ownerUid }
        if (userId && isBrowser)
          try {
            window.localStorage.setItem(
              `${STORAGE_PREFIX}:${userId}`,
              JSON.stringify(value)
            )
          } catch {
            /* Selection still works without local storage. */
          }
        return value
      })
    },
    [userId]
  )

  const clearActiveChild = useCallback(() => {
    persist(EMPTY_SELECTION)
  }, [persist])

  const value = useMemo<ActiveChildContextValue>(
    () => ({
      activeChildId: state.id,
      activeThemeId: state.themeId,
      activeOwnerUid: state.ownerUid,
      setActiveChild,
      clearActiveChild,
    }),
    [state.id, state.themeId, state.ownerUid, setActiveChild, clearActiveChild]
  )

  return (
    <ActiveChildContext.Provider value={value}>
      {children}
    </ActiveChildContext.Provider>
  )
}
