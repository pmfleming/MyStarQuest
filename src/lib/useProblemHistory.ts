import { useState, useCallback, useEffect } from 'react'

const MAX_GENERATION_ATTEMPTS = 10

export const pickUnseenProblem = <Problem>(
  generate: () => Problem,
  isRejected: (problem: Problem) => boolean,
  maxRetries = MAX_GENERATION_ATTEMPTS
) => {
  let problem = generate()
  let attempts = 0
  while (isRejected(problem) && attempts < maxRetries) {
    problem = generate()
    attempts += 1
  }
  return problem
}

/**
 * Hook to track a history of seen problem keys to avoid repetitions
 * in random generators during a single activity session.
 */
export function useProblemHistory(resetKeys: unknown[] = []) {
  const [history, setHistory] = useState<Set<string>>(new Set())

  const isSeen = useCallback((key: string) => history.has(key), [history])

  const markSeen = useCallback((key: string) => {
    setHistory((prev) => {
      const next = new Set(prev)
      next.add(key)
      return next
    })
  }, [])

  const drawProblem = useCallback(
    <Problem>(generate: () => Problem, keyOf: (problem: Problem) => string) => {
      const problem = pickUnseenProblem(generate, (candidate) =>
        isSeen(keyOf(candidate))
      )
      markSeen(keyOf(problem))
      return problem
    },
    [isSeen, markSeen]
  )

  const clearHistory = useCallback(() => {
    setHistory((previous) => (previous.size ? new Set<string>() : previous))
  }, [])

  // Auto-clear when reset keys change (e.g. child switching)
  const resetKeySignature = JSON.stringify(resetKeys)
  useEffect(() => {
    const frame = requestAnimationFrame(clearHistory)
    return () => cancelAnimationFrame(frame)
  }, [resetKeySignature, clearHistory])

  return {
    drawProblem,
    isSeen,
    markSeen,
    clearHistory,
  }
}
