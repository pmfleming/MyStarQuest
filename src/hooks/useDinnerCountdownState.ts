import { useAsyncAction } from './useAsyncAction'
import { useContext, useEffect, useRef, useState } from 'react'
import { ActivityTabVisibleContext } from '../contexts/ActivityTabContext'
import { BITE_COOLDOWN_SECONDS } from '../data/types'
import { celebrateSuccess } from '../lib/celebrate'

type UseDinnerCountdownStateArgs = {
  remaining: number
  bitesLeft: number
  isTimerRunning: boolean
  isCompleted: boolean
  biteCooldownSeconds: number
  biteCooldownEndsAt?: number | null
  timerStartedAt?: number | null
  onExpire?: () => void | Promise<void>
}

type DinnerTimer = Omit<UseDinnerCountdownStateArgs, 'onExpire'>

/** Everything the countdown shows at one clock reading. */
function dinnerCountdownAt(
  {
    remaining,
    bitesLeft,
    isTimerRunning,
    isCompleted,
    biteCooldownSeconds,
    biteCooldownEndsAt,
    timerStartedAt,
  }: DinnerTimer,
  now: number
) {
  const running = isTimerRunning && timerStartedAt != null
  const liveRemainingFloat = running
    ? Math.max(0, remaining - (now - timerStartedAt) / 1000)
    : remaining
  const liveRemaining = Math.floor(liveRemainingFloat)
  const liveCooldown = biteCooldownEndsAt
    ? Math.max(0, (biteCooldownEndsAt - now) / 1000)
    : 0
  const isCoolingDown = liveCooldown > 0
  const isSuccess = isCompleted && bitesLeft <= 0 && !isCoolingDown
  const isTimeout =
    (isCompleted || running) && liveRemainingFloat <= 0 && bitesLeft > 0
  const isFinished = isSuccess || isTimeout
  return {
    isSetup: !isTimerRunning && !isFinished && !isCoolingDown,
    isSuccess,
    isTimeout,
    isFinished,
    liveRemaining,
    liveRemainingFloat,
    liveCooldown,
    totalCooldownSeconds: biteCooldownSeconds || BITE_COOLDOWN_SECONDS,
    secRot: getSecondHandRotation(isTimerRunning, liveRemaining),
  }
}

export const useDinnerCountdownState = ({
  onExpire,
  ...timer
}: UseDinnerCountdownStateArgs) => {
  const { remaining, isTimerRunning, isCompleted, timerStartedAt } = timer
  const { runAction, ...persistence } = useAsyncAction<'expire'>()
  const expirationAttempted = useRef(false)
  const visible = useContext(ActivityTabVisibleContext)
  const expiresAt =
    isTimerRunning && timerStartedAt != null && !isCompleted
      ? timerStartedAt + remaining * 1000
      : undefined
  const now = useDinnerClock(visible, expiresAt, timer.biteCooldownEndsAt)
  const countdown = dinnerCountdownAt(timer, now)
  const { isSuccess, isTimeout } = countdown

  useEffect(() => {
    if (isSuccess) celebrateSuccess()
  }, [isSuccess])

  useEffect(() => {
    if (!isTimeout) expirationAttempted.current = false
    if (isTimeout && !isCompleted && !expirationAttempted.current) {
      expirationAttempted.current = true
      void runAction('Save dinner result', 'expire', () => onExpire?.())
    }
  }, [isCompleted, isTimeout, onExpire, runAction])
  const { animSlice, biteVis } = useBiteAnimation(timer.bitesLeft)

  return { persistence, animSlice, biteVis, ...countdown }
}

// A bite shows the slice leaving, then clears it once the animation ends.
function useBiteAnimation(bitesLeft: number) {
  const [animSlice, setAnimSlice] = useState<number | null>(null)
  const [biteVis, setBiteVis] = useState(false)
  const prevBites = useRef(bitesLeft)
  useEffect(() => {
    if (bitesLeft < prevBites.current) {
      setAnimSlice(bitesLeft)
      setBiteVis(false)
      const showBiteTimer = setTimeout(() => setBiteVis(true), 20)
      const clearBiteTimer = setTimeout(() => setAnimSlice(null), 800)
      prevBites.current = bitesLeft
      return () => {
        clearTimeout(showBiteTimer)
        clearTimeout(clearBiteTimer)
      }
    }
    prevBites.current = bitesLeft
  }, [bitesLeft])
  return { animSlice, biteVis }
}

const getSecondHandRotation = (
  isTimerRunning: boolean,
  liveRemaining: number
) => {
  if (!isTimerRunning || liveRemaining <= 0) return 0
  const seconds = liveRemaining % 60 || 60
  return ((Math.ceil(seconds / 2) * 2) / 60) * 180
}

// Own the visibility listener and timer together so both always stop on cleanup.
function useDinnerClock(
  visible: boolean,
  expiresAt?: number,
  biteCooldownEndsAt?: number | null
) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let timer: number | undefined
    const updateTimer = () => {
      window.clearTimeout(timer)
      if (document.hidden) return
      const time = Date.now()
      setNow(time)
      const nextDeadline = Math.min(
        ...[expiresAt, biteCooldownEndsAt].filter(
          (deadline): deadline is number => deadline != null && deadline > time
        )
      )
      if (!Number.isFinite(nextDeadline)) return
      // Retained inactive tabs only wake at a meaningful state transition.
      const delay = visible
        ? Math.min(250, nextDeadline - time)
        : nextDeadline - time
      timer = window.setTimeout(updateTimer, delay)
    }

    updateTimer()
    document.addEventListener('visibilitychange', updateTimer)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', updateTimer)
    }
  }, [visible, expiresAt, biteCooldownEndsAt])

  return now
}
