import { buildDateKey, getDateKeyInTimeZone, parseDateKey } from './today'
import { dateFormats } from './dateFormats'
import { getMealPeriod, type MealPeriod } from './mealTime'

export type HistoryKind = 'chores' | 'tests' | 'rewards' | 'activity'
export type HistoryView = 'all' | 'completed' | 'chores' | 'tests' | 'rewards'
export type HistoryPeriod = 'day' | 'week' | 'month' | 'year'
export type HistoryDocument = { id: string; data: Record<string, unknown> }
export type CalendarHistoryEntry = {
  id: string
  kind: HistoryKind
  title: string
  dateKey: string
  time?: string
  timestamp: number
  stars: number
  imageKey: string
  taskType: string
  mealPeriod?: MealPeriod
  pending: boolean
  outcome: string
}

const hasDateConverter = (value: object): value is { toDate: () => unknown } =>
  'toDate' in value && typeof value.toDate === 'function'

function asDate(value: unknown): Date | undefined {
  if (typeof value === 'number') value = new Date(value)
  if (value && typeof value === 'object' && hasDateConverter(value))
    value = value.toDate()
  return value instanceof Date && Number.isFinite(value.getTime())
    ? value
    : undefined
}
const finite = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0
const text = (value: unknown) => (typeof value === 'string' ? value : '')
const fallbackTitles: Record<HistoryKind, string> = {
  rewards: 'Granted reward',
  tests: 'Completed test',
  chores: 'Completed chore',
  activity: 'Completed activity',
}

type HistoryDefinitions = Record<
  Exclude<HistoryKind, 'activity'>,
  Map<string, Record<string, unknown>>
>
type HistorySource = HistoryDocument & { reward: boolean }

const isCanonicalDateKey = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  buildDateKey(parseDateKey(value)) === value

function taskKind(
  data: HistoryDocument['data'],
  definitions: HistoryDefinitions
): HistoryKind {
  const taskId = text(data.taskId)
  return (
    (['tests', 'chores'] as const).find((collection) =>
      data.taskCollection
        ? data.taskCollection === collection
        : definitions[collection].has(taskId)
    ) ?? 'activity'
  )
}

function historyDateKey(
  data: HistoryDocument['data'],
  date: Date | undefined,
  timeZone: string
) {
  const storedDay = text(data.dateKey)
  if (isCanonicalDateKey(storedDay)) return storedDay
  return date ? getDateKeyInTimeZone(date, timeZone) : ''
}

// Redemptions and task events record the same facts under different fields.
const sourceFields = ({ data, reward }: HistorySource) =>
  reward
    ? {
        prefix: 'reward',
        ref: data.rewardId,
        title: data.rewardTitle ?? data.title,
        stars: data.costStars,
      }
    : {
        prefix: 'task',
        ref: data.taskId,
        title: data.taskTitle,
        stars: data.delta,
      }

function buildHistoryEntry(
  source: HistorySource,
  definitions: HistoryDefinitions,
  timeZone: string
): CalendarHistoryEntry[] {
  const { id, data, reward } = source
  const date = asDate(data.occurredAt) ?? asDate(data.createdAt)
  const dateKey = historyDateKey(data, date, timeZone)
  if (!dateKey) return []
  const fields = sourceFields(source)
  const kind = reward ? 'rewards' : taskKind(data, definitions)
  const definition = definitions[kind === 'activity' ? 'chores' : kind].get(
    text(fields.ref)
  )
  const taskType = text(data.taskType) || text(definition?.taskType)
  return [
    {
      id: `${fields.prefix}-${id}`,
      kind,
      title:
        text(fields.title) || text(definition?.title) || fallbackTitles[kind],
      dateKey,
      time: date ? dateFormats(timeZone).time.format(date) : undefined,
      timestamp: date?.getTime() ?? 0,
      stars: finite(fields.stars),
      imageKey: text(data.imageKey ?? definition?.imageKey),
      taskType,
      mealPeriod:
        !reward && taskType === 'eating' && date
          ? getMealPeriod(date, timeZone)
          : undefined,
      pending: data.pending === true,
      outcome: text(data.outcome) || 'success',
    },
  ]
}

export function buildCalendarHistory(
  events: HistoryDocument[],
  redemptions: HistoryDocument[],
  chores: HistoryDocument[],
  tests: HistoryDocument[],
  rewards: HistoryDocument[],
  timeZone: string
): CalendarHistoryEntry[] {
  const index = (items: HistoryDocument[]) =>
    new Map(items.map(({ id, data }) => [id, data]))
  const definitions = {
    chores: index(chores),
    tests: index(tests),
    rewards: index(rewards),
  }
  return [
    ...events.map((item) => ({ ...item, reward: false })),
    ...redemptions.map((item) => ({ ...item, reward: true })),
  ]
    .flatMap((source) => buildHistoryEntry(source, definitions, timeZone))
    .sort(
      (a, b) =>
        b.dateKey.localeCompare(a.dateKey) ||
        b.timestamp - a.timestamp ||
        a.id.localeCompare(b.id)
    )
}

export function historyRange(dateKey: string, period: HistoryPeriod) {
  const start = parseDateKey(dateKey)
  const end = parseDateKey(dateKey)
  if (period === 'week') {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    end.setTime(start.getTime())
    end.setDate(end.getDate() + 6)
  } else if (period === 'month') {
    start.setDate(1)
    end.setMonth(end.getMonth() + 1, 0)
  } else if (period === 'year') {
    start.setMonth(0, 1)
    end.setMonth(11, 31)
  }
  return { start: buildDateKey(start), end: buildDateKey(end) }
}

export function shiftHistoryDate(
  dateKey: string,
  period: HistoryPeriod,
  delta: number
) {
  const date = parseDateKey(dateKey)
  if (period === 'day' || period === 'week')
    date.setDate(date.getDate() + delta * (period === 'week' ? 7 : 1))
  else {
    const day = date.getDate()
    date.setDate(1)
    date.setMonth(date.getMonth() + delta * (period === 'year' ? 12 : 1))
    date.setDate(
      Math.min(
        day,
        new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
      )
    )
  }
  return buildDateKey(date)
}

export function selectCalendarHistory(
  entries: CalendarHistoryEntry[],
  dateKey: string,
  view: HistoryView,
  period: HistoryPeriod
) {
  const { start, end } = historyRange(dateKey, period)
  return entries.filter(
    (entry) =>
      entry.dateKey >= start &&
      entry.dateKey <= end &&
      (view === 'all' ||
        (view === 'completed' ? entry.kind !== 'rewards' : entry.kind === view))
  )
}
