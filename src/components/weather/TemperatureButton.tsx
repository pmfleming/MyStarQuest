import { useEffect, useLayoutEffect, useRef } from 'react'

/** One half of the thermometer. A completed tap steps once; holding repeats. */
export default function TemperatureButton({
  warmer,
  disabled,
  onStep,
  describedBy,
}: {
  warmer: boolean
  disabled: boolean
  onStep: () => void
  describedBy: string
}) {
  const step = useRef(onStep)
  const timer = useRef<number | undefined>(undefined)
  const ignoreClick = useRef(false)
  function stop() {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }
  useLayoutEffect(() => {
    step.current = onStep
    if (disabled) stop()
  }, [onStep, disabled])
  useEffect(() => {
    function cancel() {
      stop()
      ignoreClick.current = true
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      stop()
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])
  return (
    <button
      type="button"
      className={`weather-temp-zone ${warmer ? 'warmer' : 'cooler'}`}
      aria-label={warmer ? 'Increase temperature' : 'Decrease temperature'}
      aria-describedby={describedBy}
      disabled={disabled}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        ignoreClick.current = false
        stop()
        timer.current = window.setTimeout(function repeat() {
          ignoreClick.current = true
          timer.current = window.setTimeout(repeat, 160)
          step.current()
        }, 480)
      }}
      onPointerMove={(event) => {
        if (timer.current === undefined || !event.isPrimary) return
        const { top, bottom, left, right } =
          event.currentTarget.getBoundingClientRect()
        if (
          event.clientY < top ||
          event.clientY >= bottom ||
          event.clientX < left ||
          event.clientX >= right
        ) {
          stop()
          ignoreClick.current = true
        }
      }}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      onPointerCancel={() => {
        stop()
        ignoreClick.current = true
      }}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (!ignoreClick.current || event.detail === 0) onStep()
      }}
    />
  )
}
