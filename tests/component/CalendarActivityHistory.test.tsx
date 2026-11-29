import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import CalendarActivityHistory from '../../src/components/CalendarActivityHistory'
import { themes } from '../../src/contexts/ThemeContext'
import type { HistoryPeriod, HistoryView } from '../../src/lib/calendarHistory'
import { buildCalendarHistory } from '../../src/lib/calendarHistory'
import { getThemeAsset } from '../../src/ui/themeAssets'
import { TEST_TYPES } from '../../src/data/types'
import { testCategory } from '../../src/data/testCategories'

const subjectAssets = import.meta.glob<string>(
  '../../src/assets/themes/teenie/tests/*.svg',
  { eager: true, query: '?url', import: 'default' }
)

const selection = vi.hoisted(() => ({
  selectedDateKey: '2026-10-22',
  setSelectedDateKey: vi.fn(),
}))
vi.mock('../../src/contexts/SelectedDateContext', () => ({
  useSelectedDate: () => selection,
}))
const entries = buildCalendarHistory(
  [
    {
      id: 'tidy',
      data: {
        taskTitle: 'Tidy room',
        taskCollection: 'chores',
        dateKey: '2026-10-22',
        delta: 2,
      },
    },
    {
      id: 'piano',
      data: {
        taskTitle: 'Piano',
        taskCollection: 'chores',
        dateKey: '2026-10-19',
        delta: 1,
      },
    },
    {
      id: 'math',
      data: {
        taskTitle: 'Maths',
        taskCollection: 'tests',
        dateKey: '2026-10-22',
        delta: 3,
      },
    },
  ],
  [
    {
      id: 'gift',
      data: {
        rewardTitle: 'Cards',
        costStars: 4,
        createdAt: new Date('2026-10-22T12:00:00Z'),
      },
    },
    {
      id: 'old',
      data: {
        rewardTitle: 'Birthday toy',
        costStars: 10,
        createdAt: new Date('2026-01-01T12:00:00Z'),
      },
    },
  ],
  [],
  [],
  [],
  'Europe/London'
)

it.each(['teenie', 'princess'] as const)(
  'uses the recorded meal time for food artwork in the %s theme',
  (themeId) => {
    const history = buildCalendarHistory(
      [
        {
          id: 'snapshot',
          data: {
            taskId: 'deleted-dinner',
            taskTitle: 'Dinner',
            taskCollection: 'chores',
            taskType: 'eating',
            imageKey: '',
            dateKey: '2026-10-22',
            occurredAt: Date.parse('2026-10-22T06:15:00Z'),
            delta: 2,
          },
        },
        {
          id: 'lunch',
          data: {
            taskId: 'dinner',
            dateKey: '2026-10-22',
            createdAt: new Date('2026-10-22T10:00:00Z'),
            delta: 2,
          },
        },
        {
          id: 'evening',
          data: {
            taskId: 'dinner',
            dateKey: '2026-10-22',
            occurredAt: Date.parse('2026-10-22T16:00:00Z'),
            delta: 2,
            pending: true,
          },
        },
        {
          id: 'legacy',
          data: {
            taskId: 'dinner',
            dateKey: '2026-10-22',
            delta: 2,
          },
        },
        {
          id: 'tidy',
          data: {
            taskTitle: 'Tidy room',
            taskCollection: 'chores',
            taskType: 'standard',
            imageKey: 'tidyingUp',
            dateKey: '2026-10-22',
            delta: 1,
          },
        },
        {
          id: 'dressed',
          data: {
            taskTitle: 'Get Dressed',
            taskCollection: 'chores',
            taskType: 'standard',
            imageKey: 'gettingDressedQuickly',
            dateKey: '2026-10-22',
            delta: 2,
          },
        },
        {
          id: 'water',
          data: {
            taskTitle: 'Water check',
            taskCollection: 'chores',
            taskType: 'watertoiletcheck',
            dateKey: '2026-10-22',
            delta: 1,
          },
        },
      ],
      [],
      [{ id: 'dinner', data: { title: 'Dinner', taskType: 'eating' } }],
      [],
      [],
      'Europe/Amsterdam'
    )
    expect(history.find(({ id }) => id === 'task-snapshot')).toMatchObject({
      title: 'Dinner',
      taskType: 'eating',
      time: '08:15',
      mealPeriod: 'breakfast',
      stars: 2,
    })
    render(
      <CalendarActivityHistory
        theme={themes[themeId]}
        entries={history}
        view="completed"
        onViewChange={vi.fn()}
        period="day"
        onPeriodChange={vi.fn()}
        childId="child"
        loading={false}
        error={false}
      />
    )
    const dinners = screen.getAllByRole('button', { name: /^Dinner,/ })
    expect(dinners).toHaveLength(2)
    for (const row of dinners) {
      expect(
        row.querySelector('.calendar-history__artwork > img')
      ).toHaveAttribute('src', getThemeAsset(themeId, 'dinnerOverview'))
    }
    for (const [title, role] of [
      ['Breakfast', 'eatingBreakfastIcon'],
      ['Lunch', 'eatingLunchIcon'],
      ['Tidy room', 'tidyingUp'],
      ['Get Dressed', 'gettingDressed'],
      ['Water check', 'waterToiletOverview'],
    ] as const) {
      const row = screen.getByRole('button', { name: new RegExp(`^${title},`) })
      expect(
        row.querySelector('.calendar-history__artwork > img')
      ).toHaveAttribute('src', getThemeAsset(themeId, role))
    }
  }
)

it.each(['teenie', 'princess'] as const)(
  'renders all seven study subjects from saved and legacy records in %s history',
  (themeId) => {
    const types = TEST_TYPES.filter((type) =>
      ['letters', 'numbers'].includes(testCategory[type])
    )
    const history = buildCalendarHistory(
      types.flatMap((type) =>
        ['snapshot', 'legacy', 'empty'].map((source) => ({
          id: `${type}-${source}`,
          data: {
            taskId: `${type}-${source}`,
            taskTitle: `${type} ${source}`,
            taskCollection: 'tests',
            taskType:
              source === 'snapshot'
                ? type
                : source === 'empty'
                  ? ''
                  : undefined,
            // A saved chore image must not disguise a known test subject.
            imageKey: source === 'snapshot' ? 'gettingDressedQuickly' : '',
            dateKey: '2026-10-22',
            delta: 3,
            pending: source === 'empty',
          },
        }))
      ),
      [
        {
          id: 'reward',
          data: {
            rewardTitle: 'Gift',
            taskType: 'math',
            dateKey: '2026-10-22',
            costStars: 2,
          },
        },
      ],
      [],
      types.flatMap((type) =>
        ['legacy', 'empty'].map((source) => ({
          id: `${type}-${source}`,
          data: { taskType: type },
        }))
      ),
      [],
      'Europe/Amsterdam'
    )
    const { container } = render(
      <CalendarActivityHistory
        theme={themes[themeId]}
        entries={history}
        view="all"
        onViewChange={vi.fn()}
        period="day"
        onPeriodChange={vi.fn()}
        childId="child"
        loading={false}
        error={false}
      />
    )
    const subjectImages = new Set<string>()
    for (const type of types) {
      for (const source of ['snapshot', 'legacy', 'empty']) {
        const row = screen.getByRole('button', {
          name: new RegExp(`^${type} ${source},`),
        })
        const scene = row.querySelector('.test-work-mat-artwork')
        expect(scene).toHaveAttribute('data-test-type', type)
        const layers = scene!.querySelectorAll('image')
        expect(layers).toHaveLength(3)
        expect(layers[0]).toHaveAttribute(
          'href',
          expect.stringContaining(
            themeId === 'teenie'
              ? 'dadaping-study-desk.webp'
              : 'princess-study-desk.webp'
          )
        )
        expect(layers[1]).toHaveAttribute(
          'href',
          subjectAssets[`../../src/assets/themes/teenie/tests/${type}.svg`]
        )
        expect(layers[2]).toHaveAttribute(
          'href',
          layers[0]!.getAttribute('href')
        )
        subjectImages.add(layers[1]!.getAttribute('href')!)
      }
    }
    expect(
      screen.getAllByRole('status', { name: 'Waiting to sync' })
    ).toHaveLength(7)
    expect(
      screen
        .getByRole('button', { name: /^Gift,/ })
        .querySelector('.test-work-mat-artwork')
    ).toBeNull()
    expect(subjectImages.size).toBe(7)
    const clips = [...container.querySelectorAll('clipPath')].map(
      (clip) => clip.id
    )
    expect(clips).toHaveLength(21)
    expect(new Set(clips).size).toBe(21)
  }
)

function Harness({
  childId = 'child',
  loading = false,
  error = false,
}: {
  childId?: string | null
  loading?: boolean
  error?: boolean
}) {
  const [view, setView] = useState<HistoryView>('all')
  const [period, setPeriod] = useState<HistoryPeriod>('day')
  return (
    <CalendarActivityHistory
      theme={themes.princess}
      entries={entries}
      view={view}
      onViewChange={setView}
      period={period}
      onPeriodChange={setPeriod}
      childId={childId}
      loading={loading}
      error={error}
    />
  )
}
it('uses three bottom buttons and preserves the period while Calendar stays on the selected day', () => {
  render(<Harness />)
  expect(
    screen.queryByRole('radiogroup', { name: 'History type' })
  ).not.toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Calendar', exact: true })
  ).toHaveAttribute('aria-pressed', 'true')
  for (const title of ['Tidy room', 'Maths', 'Cards']) {
    expect(
      screen.getByRole('button', { name: new RegExp(`^${title},`) })
    ).toBeVisible()
  }
  fireEvent.click(screen.getByRole('radio', { name: 'Week' }))
  expect(
    screen.queryByRole('button', { name: /^Piano,/ })
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Chores/Tasks' }))
  expect(screen.getByRole('button', { name: /^Piano,/ })).toBeVisible()
  expect(screen.getByRole('button', { name: /^Maths,/ })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: /^Cards,/ })
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Rewards', exact: true }))
  expect(screen.getByRole('radio', { name: 'Week' })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  expect(screen.queryByRole('radio', { name: 'Year' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Cards,/ })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: /^Maths,/ })
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
  expect(
    screen.queryByRole('button', { name: /^Birthday toy,/ })
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Calendar', exact: true }))
  expect(screen.getByRole('radio', { name: 'Month' })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  expect(
    screen.queryByRole('button', { name: /^Piano,/ })
  ).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Cards,/ })).toBeVisible()
})
it('distinguishes no child, loading, failed loading, and an empty period', () => {
  const { rerender } = render(<Harness childId={null} />)
  expect(
    screen.getByRole('status', { name: 'Select a child to see their history' })
  ).toBeVisible()
  expect(
    screen.queryByRole('button', { name: /^Tidy room,/ })
  ).not.toBeInTheDocument()
  rerender(<Harness loading />)
  expect(screen.getByRole('status', { name: 'Loading history' })).toBeVisible()
  rerender(<Harness error />)
  expect(screen.getByRole('alert')).toHaveAccessibleName(
    expect.stringContaining('History could not be loaded')
  )
  selection.selectedDateKey = '2024-01-01'
  rerender(<Harness />)
  expect(
    screen.getByRole('status', { name: 'No activity recorded this day' })
  ).toBeVisible()
  selection.selectedDateKey = '2026-10-22'
})

it('keeps history filters image-led alongside the illustrated date control', () => {
  const { container } = render(<Harness />)
  for (const name of ['Calendar', 'Chores/Tasks', 'Rewards']) {
    fireEvent.click(screen.getByRole('button', { name, exact: true }))
    const month = screen.queryByRole('radio', { name: 'Month' })
    if (month) fireEvent.click(month)
    const walker = document.createTreeWalker(
      container.querySelector('.calendar-history__views')!,
      NodeFilter.SHOW_TEXT
    )
    const longLabels: string[] = []
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim() ?? ''
      if ((text.match(/\p{L}+/gu) ?? []).length > 1) longLabels.push(text)
    }
    expect(longLabels).toEqual([])
  }
})
