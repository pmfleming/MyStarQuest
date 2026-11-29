import { clockGeometry, explorerUi } from './dayNightExplorer.constants.ts'

export const normalizeMinutes = (totalMinutes: number) => {
  return (
    ((totalMinutes % explorerUi.totalMinutes) + explorerUi.totalMinutes) %
    explorerUi.totalMinutes
  )
}

export const normalizeExactTime = (
  totalMinutes: number,
  totalSeconds: number
) => {
  let normalizedMinutes = totalMinutes
  let normalizedSeconds = totalSeconds

  if (normalizedSeconds >= 60 || normalizedSeconds < 0) {
    const minuteCarry = Math.floor(normalizedSeconds / 60)
    normalizedMinutes += minuteCarry
    normalizedSeconds -= minuteCarry * 60

    if (normalizedSeconds < 0) {
      normalizedMinutes -= 1
      normalizedSeconds += 60
    }
  }

  return {
    minutes: normalizedMinutes,
    seconds: normalizedSeconds,
  }
}

export const formatTime = (totalMinutes: number) => {
  const normalizedMinutes = Math.floor(normalizeMinutes(totalMinutes))
  const h24 = Math.floor(normalizedMinutes / 60)
  const minutes = normalizedMinutes % 60
  const h12 = h24 % 12 || 12

  return {
    h: String(h12).padStart(2, '0'),
    m: String(minutes).padStart(2, '0'),
    ampm: h24 < 12 ? 'AM' : 'PM',
  }
}

export const roundedRectPerimeterPoint = (
  t: number,
  width: number,
  height: number,
  radius: number
) => {
  const turns = ((t % 1) + 1) % 1
  const theta = turns * Math.PI * 2
  const dx = Math.sin(theta)
  const dy = -Math.cos(theta)
  const halfWidth = width / 2
  const halfHeight = height / 2
  const roundedRadius = Math.min(radius, halfWidth, halfHeight)
  const straightHalfWidth = halfWidth - roundedRadius
  const straightHalfHeight = halfHeight - roundedRadius
  const absDx = Math.abs(dx)
  const absDy = Math.abs(dy)
  const point = (x: number, y: number) => ({
    x: clockGeometry.cx + Math.sign(dx) * x,
    y: clockGeometry.cy + Math.sign(dy) * y,
  })
  const epsilon = 1e-6
  if (absDx < epsilon) return point(0, halfHeight)
  if (absDy < epsilon) return point(halfWidth, 0)

  const verticalY = absDy * (halfWidth / absDx)
  if (verticalY <= straightHalfHeight + epsilon)
    return point(halfWidth, verticalY)
  const horizontalX = absDx * (halfHeight / absDy)
  if (horizontalX <= straightHalfWidth + epsilon)
    return point(horizontalX, halfHeight)

  // Intersect the unit ray with the circle centered at the rounded corner.
  const projection = absDx * straightHalfWidth + absDy * straightHalfHeight
  const centerSquared = straightHalfWidth ** 2 + straightHalfHeight ** 2
  const offset = Math.sqrt(
    Math.max(0, projection ** 2 - (centerSquared - roundedRadius ** 2))
  )
  const distance = projection + offset
  return point(absDx * distance, absDy * distance)
}

export const lerpPoint = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  amount: number
) => {
  return {
    x: from.x + (to.x - from.x) * amount,
    y: from.y + (to.y - from.y) * amount,
  }
}

export const getClockAngles = (minutes: number, seconds: number) => {
  const fractionalMinutes = minutes + seconds / 60

  return {
    minuteAngle: (fractionalMinutes / 60) * 360,
    hourAngle: (fractionalMinutes / 720) * 360,
    secondAngle: (seconds / 60) * 360,
  }
}
