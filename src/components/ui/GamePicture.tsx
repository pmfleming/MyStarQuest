import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import MotionImage from './MotionImage'

type PictureProps = ComponentPropsWithoutRef<'img'>

const waveHeight = 0.045

// Draw a travelling fold across the original flag. The hoist stays anchored
// and the free edge has enough headroom to wave without clipping the design.
function paintFlag(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  time: number
) {
  const { width, height } = ctx.canvas
  const amplitude = height * waveHeight
  const h = height - 2 * amplitude
  const scale = image.naturalWidth / width
  const phase = (time * Math.PI * 2) / 2700
  ctx.clearRect(0, 0, width, height)
  for (let x = 0; x < width; x += 2) {
    const u = x / width
    const angle = u * Math.PI * 2.4 - phase
    const y = amplitude * (1 + u * Math.sin(angle))
    ctx.drawImage(
      image,
      x * scale,
      0,
      2 * scale,
      image.naturalHeight,
      x,
      y,
      2,
      h
    )
    const light = Math.cos(angle) * u
    ctx.fillStyle = light > 0 ? '#fff' : '#17132b'
    ctx.globalAlpha = Math.abs(light) * 0.14
    ctx.fillRect(x, y, 2, h)
    ctx.globalAlpha = 1
  }
}

function WavingFlag({ alt, className, style, ...props }: PictureProps) {
  const still = useRef<HTMLImageElement>(null)
  const wave = useRef<HTMLCanvasElement>(null)
  // Keep the edge of a white field legible against a white answer card.
  const flagStyle = {
    filter: 'drop-shadow(0 1px 1.5px rgb(23 19 43 / 28%))',
    ...style,
  }

  useEffect(() => {
    const image = still.current
    const canvas = wave.current
    if (!image || !canvas || !window.matchMedia) return
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
    let frame = 0
    const stop = () => {
      cancelAnimationFrame(frame)
      canvas.hidden = true
      image.hidden = false
    }
    const start = () => {
      stop()
      if (!motion.matches || !image.complete || !image.naturalWidth) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      canvas.width = 384
      canvas.height = Math.round(
        (canvas.width * image.naturalHeight) /
          image.naturalWidth /
          (1 - 2 * waveHeight)
      )
      let last = -Infinity
      const draw = (time: number) => {
        if (time - last >= 1000 / 30) {
          paintFlag(ctx, image, time)
          last = time
        }
        frame = requestAnimationFrame(draw)
      }
      draw(performance.now())
      image.hidden = true
      canvas.hidden = false
    }
    image.addEventListener('load', start)
    motion.addEventListener('change', start)
    start()
    return () => {
      stop()
      motion.removeEventListener('change', start)
      image.removeEventListener('load', start)
    }
  }, [props.src])

  return (
    <>
      <img
        ref={still}
        alt={alt}
        style={flagStyle}
        className={className}
        {...props}
      />
      <canvas
        ref={wave}
        hidden
        className={className}
        style={flagStyle}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={!alt || undefined}
      />
    </>
  )
}

export default function GamePicture({
  flag,
  enabled,
  ...image
}: PictureProps & { flag: boolean; enabled?: boolean }) {
  return flag ? (
    <WavingFlag key={image.src} {...image} />
  ) : (
    <MotionImage enabled={enabled} {...image} />
  )
}
