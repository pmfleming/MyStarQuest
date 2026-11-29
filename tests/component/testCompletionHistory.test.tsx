import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useTests } from '../../src/data/useTests'
import { TEST_TYPES, type TestType } from '../../src/data/types'
import { testCategory } from '../../src/data/testCategories'
import { themes } from '../../src/contexts/ThemeContext'
import { useTaskActivityState } from '../../src/hooks/useTaskActivityState'
import { useTestCheckTriggers } from '../../src/hooks/useTestCheckTriggers'
import { createTestActivityBindings } from '../../src/ui/testActivityBindings'
import { createUnifiedChoreDescriptor } from '../../src/ui/unifiedChoreDescriptors'
import {
  buildCalendarHistory,
  selectCalendarHistory,
} from '../../src/lib/calendarHistory'
import { getTodayDescriptor } from '../../src/lib/today'
import * as largeProblems from '../../src/lib/largeNumbersProblems'
import * as positionalProblems from '../../src/lib/positionalNotationProblems'
import * as sharingProblems from '../../src/lib/sharingProblems'

// Keep the actual activities, page bindings, useTests, and star transaction.
// Only the external storage/auth boundary is replaced with an in-memory store.
const storage = vi.hoisted(() => ({
  documents: new Map<string, Record<string, unknown>>(),
  nextId: 0,
  items: [],
}))
vi.mock('../../src/firebaseDb', () => ({ db: {} }))
vi.mock('../../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: { uid: 'parent' } }),
}))
vi.mock('../../src/contexts/ActiveChildContext', () => ({
  useActiveChild: () => ({ activeChildId: 'child' }),
}))
vi.mock('../../src/sharing/ChildAccessContext', () => ({
  useDataScope: () => ({
    storageKey: 'parent',
    canAdmin: true,
    timeZone: 'Europe/Amsterdam',
  }),
}))
vi.mock('../../src/data/useUserCollection', () => ({
  useUserCollection: () => storage.items,
}))
vi.mock('../../src/offline/platform', () => ({ isOfflineEnabled: () => false }))
vi.mock('../../src/offline/actions', () => ({
  saveActivityPatch: vi.fn(),
  saveDocument: vi.fn(),
}))
vi.mock('../../src/offline/runtime', () => ({ offlineRuntime: vi.fn() }))
vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))
vi.mock('firebase/firestore', () => ({
  doc: (...parts: unknown[]) =>
    parts.length === 1
      ? `${parts[0]}/event-${++storage.nextId}`
      : parts.slice(1).join('/'),
  collection: (_db: unknown, ...parts: string[]) => parts.join('/'),
  serverTimestamp: () => new Date(),
  increment: (value: number) => ({ increment: value }),
  runTransaction: async (
    _db: unknown,
    callback: (tx: unknown) => Promise<unknown>
  ) => {
    const writes: (() => void)[] = []
    const result = await callback({
      get: async (path: string) => ({
        exists: () => storage.documents.has(path),
        data: () => storage.documents.get(path),
      }),
      set: (path: string, data: Record<string, unknown>) =>
        writes.push(() => storage.documents.set(path, { ...data })),
      update: (path: string, patch: Record<string, unknown>) =>
        writes.push(() => {
          const data = { ...storage.documents.get(path) }
          for (const [key, value] of Object.entries(patch)) {
            data[key] =
              value && typeof value === 'object' && 'increment' in value
                ? Number(data[key] ?? 0) + Number(value.increment)
                : value
          }
          storage.documents.set(path, data)
        }),
      delete: (path: string) =>
        writes.push(() => storage.documents.delete(path)),
    })
    writes.forEach((write) => write())
    return result
  },
}))

function Harness({ type }: { type: TestType }) {
  const tests = useTests()
  const activity = useTaskActivityState()
  const triggers = useTestCheckTriggers()
  const item = tests.tests.find((test) => test.taskType === type)!
  const descriptor = createUnifiedChoreDescriptor({
    theme: themes.teenie,
    ...createTestActivityBindings({ activity, triggers, ...tests }),
  })
  const action = descriptor.getPrimaryAction!(item)!
  return (
    <>
      <button onClick={() => action.onClick(item)}>Activity action</button>
      {descriptor.renderItem!(item)}
    </>
  )
}

const events = () =>
  [...storage.documents]
    .filter(([path]) => path.includes('/starEvents/'))
    .map(([id, data]) => ({ id, data }))
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name, exact: true }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-11-17T10:00:00Z'))
  storage.documents.clear()
  storage.documents.set('users/parent/children/child', { totalStars: 0 })
  storage.nextId = 0
  vi.spyOn(largeProblems, 'generateLargeNumbersProblem').mockReturnValue({
    a: 1,
    b: 1,
    operation: '+',
  })
  vi.spyOn(
    positionalProblems,
    'generateProgressivePositionalNotationProblem'
  ).mockReturnValue({ target: 2 })
  vi.spyOn(sharingProblems, 'generateSharingProblem').mockReturnValue({
    total: 2,
    containers: 2,
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function answer(type: TestType) {
  if (type === 'alphabet') {
    const source = screen
      .getByAltText('Identify the first letter')
      .getAttribute('src')!
    click(source.split('/').pop()![0].toLowerCase())
  } else if (type === 'spelling') {
    // The word picture and tiles both expose the word being spelled.
    const word = await vi.waitFor(async () => {
      const picture = [...document.images].find(
        (img) =>
          img.alt && document.querySelector(`div[aria-label="${img.alt}"]`)
      )
      if (picture) return picture.alt.toLowerCase()
      // Starting the first round can schedule a second frame after the history reset.
      await act(() => {
        vi.advanceTimersToNextFrame()
      })
      throw new Error('Waiting for the spelling word')
    })
    for (const letter of word) {
      click(letter)
      await tick(450)
    }
    await tick(1100)
    return
  } else if (type === 'fractions') {
    const example = screen
      .getByRole('img', { name: /^Example:/ })
      .getAttribute('aria-label')!
    click(example.replace('Example: ', ''))
  } else {
    if (type === 'math') {
      // Fix only arithmetic's random operands: 8 + 8 = 16.
      for (let i = 0; i < 16; i++) click('Add one dot')
    } else if (type === 'sharing') {
      for (const button of screen.getAllByRole('button', {
        name: /^Give one to /,
      }))
        fireEvent.click(button)
    } else {
      const button = screen.getByRole('button', {
        name: type === 'large-numbers' ? 'Add one ones' : 'Add one',
        exact: true,
      })
      fireEvent.click(button)
      fireEvent.click(button)
    }
    click('Activity action')
  }
  await tick(1500)
}

it.each(
  TEST_TYPES.filter((type) =>
    ['letters', 'numbers'].includes(testCategory[type])
  )
)(
  '%s records exactly one completed test after all five problems, visible in completion history',
  async (type) => {
    if (type === 'math') vi.spyOn(Math, 'random').mockReturnValue(0.75)
    render(<Harness type={type} />)
    await act(async () => {
      await vi.dynamicImportSettled()
    })
    click('Activity action')
    await tick(20)
    expect(events()).toHaveLength(0)
    for (let problem = 0; problem < 5; problem++) {
      await answer(type)
      expect(events()).toHaveLength(problem === 4 ? 1 : 0)
    }
    await tick(5000)
    expect(events()).toHaveLength(1)
    const dateKey = getTodayDescriptor(new Date(), 'Europe/Amsterdam').dateKey
    expect(events()[0].data).toMatchObject({
      childId: 'child',
      taskCollection: 'tests',
      taskType: type,
      taskId: `default-${type}-child`,
      dateKey,
      delta: 3,
      outcome: 'success',
    })
    const history = selectCalendarHistory(
      buildCalendarHistory(events(), [], [], [], [], 'Europe/Amsterdam'),
      dateKey,
      'completed',
      'day'
    )
    expect(history).toHaveLength(1)
    expect(history[0]).toMatchObject({
      kind: 'tests',
      taskType: type,
      stars: 3,
      outcome: 'success',
    })
    expect(history[0].time).toBeTruthy()
    expect(
      storage.documents.get('users/parent/children/child')?.totalStars
    ).toBe(3)
  }
)
