export const UNCHANGED = Symbol('unchanged offline mutation')

// Plain objects and arrays are both read by string key here.
const isIndexable = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (a instanceof Date || b instanceof Date)
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  if (
    !isIndexable(a) ||
    !isIndexable(b) ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && sameValue(a[key], b[key]))
  )
}

// Incoming snapshots are fresh clones; reuse unchanged subtrees for selectors.
export function shareSnapshot<T>(previous: T | undefined, next: T): T {
  // Equal values are identical when either is missing, so this keeps `previous`.
  if (sameValue(previous, next)) return previous ?? next
  if (
    !isIndexable(previous) ||
    !isIndexable(next) ||
    previous instanceof Date ||
    next instanceof Date
  )
    return next
  const target: Record<string, unknown> = next
  for (const key of Object.keys(target))
    target[key] = shareSnapshot(previous[key], target[key])
  return next
}
