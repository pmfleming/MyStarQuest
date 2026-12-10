import type useExplorerClock from './useExplorerClock'
import { memo, useMemo, type CSSProperties, type RefObject } from 'react'
import type { Theme } from '../../contexts/ThemeContext'
import { uiTokens } from '../../tokens'
import hourHandSvg from '../../assets/clock/hourhand.svg'
import minuteHandSvg from '../../assets/clock/minutehand.svg'
import pivotSvg from '../../assets/clock/pivot.svg'
import secondHandSvg from '../../assets/clock/secondhand.svg'
import StepperButton from '../../components/ui/StepperButton'
import { clockGeometry, explorerUi } from './dayNightExplorer.constants.ts'
import { lerpPoint, roundedRectPerimeterPoint } from './dayNightExplorerMath'
import { getClockImageLayers } from './clockImageLayers'

type ClockHandId = 'hour' | 'minute' | 'second'

type HandConfig = {
  id: ClockHandId
  ref: RefObject<SVGGElement | null>
  angle: number
  image: string
  hitWidth: number
  hitStartY: number
}

/** The twelve numbers on one ring of the clock face. */
type FaceRing = {
  step: number
  inset: number
  radiusInset: number
  lerp: number
  fontSize: number
  opacity?: number
}
const faceRings: FaceRing[] = [
  {
    step: 1,
    inset: clockGeometry.numberInset,
    radiusInset: clockGeometry.numberRadiusInset,
    lerp: explorerUi.clockNumberLerp,
    fontSize: clockGeometry.numberFontSize,
  },
  {
    step: 5,
    inset: clockGeometry.edgeInset,
    radiusInset: clockGeometry.faceRadiusInset,
    lerp: 0.04,
    fontSize: clockGeometry.numberFontSize * 0.56,
    opacity: 0.88,
  },
]

const faceLabels = (ring: FaceRing, color: string, fontFamily: string) =>
  Array.from({ length: 12 }, (_, index) => {
    const label = (index + 1) * ring.step
    const position = lerpPoint(
      roundedRectPerimeterPoint(
        (index + 1) / 12,
        explorerUi.clockFaceWidth - ring.inset,
        clockGeometry.faceHeight - ring.inset,
        explorerUi.clockFaceRadius - ring.radiusInset
      ),
      { x: clockGeometry.cx, y: clockGeometry.cy },
      ring.lerp
    )
    return (
      <text
        key={label}
        x={position.x}
        y={position.y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={ring.fontSize}
        fontWeight="bold"
        fill={color}
        fontFamily={fontFamily}
        style={{
          pointerEvents: 'none',
          opacity: ring.opacity,
          textShadow: '0 1px 2px rgba(255,255,255,0.65)',
        }}
      >
        {label}
      </text>
    )
  })

export type ClockViewModel = ReturnType<typeof useExplorerClock>['view'] & {
  activityImage: string | null
  explorerBackdropColor: string
  explorerBaseBackgroundImage: string | null
  explorerOverlayBackgroundImage: string | null
  overlayOpacity: number
}

type ClockProps = {
  theme: Theme
  clock: ClockViewModel
}

const Clock = memo(({ theme, clock }: ClockProps) => {
  const controlHeight = explorerUi.globeCanvasSize
  const digitalClockGap = 0
  const digitalClockTop =
    controlHeight + digitalClockGap - explorerUi.digitalClockBottomInset
  const digitalClockCenterY =
    digitalClockTop + explorerUi.digitalClockAreaHeight / 2
  const controlPanelHeight = explorerUi.clockPanelHeight
  const digitalTimeStyle = {
    fontSize: clockGeometry.digitalClockTimeFontSize,
    fontWeight: 700,
    color: theme.colors.text,
    fontFamily: theme.fonts.heading,
    lineHeight: 1,
  }
  const digitalSeparatorStyle = {
    ...digitalTimeStyle,
    fontSize: clockGeometry.digitalClockSeparatorFontSize,
    opacity: 0.55,
  }
  const clockFaceLayerStyle: CSSProperties = {
    position: 'absolute',
    inset: '0 0 auto',
    height: explorerUi.globeCanvasSize,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }

  const imageLayers = getClockImageLayers(
    clock.explorerBaseBackgroundImage,
    clock.explorerOverlayBackgroundImage,
    clock.overlayOpacity
  )

  const [hourNumbers, outerMinuteLabels] = useMemo(
    () =>
      faceRings.map((ring) =>
        faceLabels(ring, theme.colors.text, theme.fonts.heading)
      ),
    [theme.colors.text, theme.fonts.heading]
  )
  const topLayer: CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: controlHeight,
  }
  const centeredTopLayer: CSSProperties = {
    ...topLayer,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }
  const topCorners = {
    borderTopLeftRadius: explorerUi.clockFaceRadius,
    borderTopRightRadius: explorerUi.clockFaceRadius,
  }

  const handConfigs: HandConfig[] = [
    {
      id: 'hour',
      ref: clock.hourHandRef,
      angle: clock.hourAngle,
      image: hourHandSvg,
      hitWidth: clockGeometry.handHitHour,
      hitStartY: clockGeometry.cy,
    },
    {
      id: 'minute',
      ref: clock.minuteHandRef,
      angle: clock.minuteAngle,
      image: minuteHandSvg,
      hitWidth: clockGeometry.handHitMinute,
      hitStartY: clockGeometry.cy,
    },
    {
      id: 'second',
      ref: clock.secondHandRef,
      angle: clock.secondAngle,
      image: secondHandSvg,
      hitWidth: clockGeometry.handHitSecond,
      hitStartY: clockGeometry.cy + clockGeometry.secondHandBaseOffset,
    },
  ]

  return (
    <div
      data-no-drag-scroll="true"
      style={{
        width: '100%',
        maxWidth: uiTokens.surfaceMaxWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: explorerUi.explorerGap,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <div
        style={{
          width: '100%',
          height: controlPanelHeight,
          position: 'relative',
          overflow: 'visible',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: explorerUi.clockFaceRadius,
            background: theme.colors.surface,
            border: `${uiTokens.listItemBorderWidth}px solid ${theme.colors.accent}`,
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            ...topLayer,
            ...topCorners,
            background: clock.explorerBackdropColor,
            zIndex: 2,
            pointerEvents: 'none',
          }}
        />

        {imageLayers.map((layer) => (
          <div
            key={layer.key}
            style={{
              ...centeredTopLayer,
              zIndex: layer.zIndex,
              pointerEvents: 'none',
            }}
          >
            <img
              src={layer.image}
              alt=""
              aria-hidden="true"
              style={{
                width: '100%',
                height: controlHeight,
                objectFit: 'cover',
                objectPosition: 'center center',
                ...topCorners,
                opacity: layer.opacity,
              }}
            />
          </div>
        ))}

        <div
          style={{
            ...centeredTopLayer,
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          {clock.activityImage ? (
            <img
              src={clock.activityImage}
              alt="Activity"
              style={{
                width: clockGeometry.activityImageWidth,
                height: controlHeight,
                objectFit: 'contain',
                objectPosition: 'center center',
              }}
            />
          ) : null}
        </div>

        <div
          style={{
            ...clockFaceLayerStyle,
            zIndex: 6,
            pointerEvents: 'none',
          }}
        >
          <svg
            width={clockGeometry.size}
            height={clockGeometry.size}
            viewBox={`0 0 ${clockGeometry.size} ${clockGeometry.size}`}
            style={{
              overflow: 'visible',
            }}
          >
            {hourNumbers}
            {outerMinuteLabels}
          </svg>
        </div>

        <div
          style={{
            ...clockFaceLayerStyle,
            zIndex: 7,
          }}
        >
          <svg
            ref={clock.svgRef}
            width={clockGeometry.size}
            height={clockGeometry.size}
            viewBox={`0 0 ${clockGeometry.size} ${clockGeometry.size}`}
            style={{
              touchAction: 'none',
              overflow: 'visible',
            }}
          >
            {handConfigs.map((hand) => {
              const height = clockGeometry[`${hand.id}HandHeight`]
              return (
                <g
                  key={hand.id}
                  ref={hand.ref}
                  className="dne-clock-hand"
                  onPointerDown={(event) => clock.onPointerDown(event, hand.id)}
                  style={{
                    transformOrigin: `${clockGeometry.cx}px ${clockGeometry.cy}px`,
                    transform: `rotate(${hand.angle}deg)`,
                    transition: clock.handTransition,
                    filter: clock.isDragging
                      ? 'none'
                      : clockGeometry.handShadow,
                  }}
                >
                  <image
                    href={hand.image}
                    x={clockGeometry.cx}
                    y={clockGeometry.cy - height}
                    width={clockGeometry[`${hand.id}HandWidth`]}
                    height={height}
                    preserveAspectRatio="xMidYMid meet"
                    transform={`rotate(${clockGeometry[`${hand.id}HandBaseRotation`]} ${clockGeometry.cx} ${clockGeometry.cy})`}
                  />
                  <line
                    x1={clockGeometry.cx}
                    y1={hand.hitStartY}
                    x2={clockGeometry.cx}
                    y2={clockGeometry.cy - height}
                    stroke="transparent"
                    strokeWidth={hand.hitWidth}
                    strokeLinecap="round"
                  />
                </g>
              )
            })}

            <image
              href={pivotSvg}
              x={clockGeometry.cx - clockGeometry.pivotSize / 2}
              y={clockGeometry.cy - clockGeometry.pivotSize / 2}
              width={clockGeometry.pivotSize}
              height={clockGeometry.pivotSize}
              preserveAspectRatio="xMidYMid meet"
              style={{
                pointerEvents: 'none',
                filter: clock.isDragging ? 'none' : clockGeometry.handShadow,
              }}
            />
          </svg>
        </div>

        <StepperButton
          theme={theme}
          direction="prev"
          onClick={() => clock.onAdjust(-15)}
          ariaLabel="Subtract 15 minutes"
          className="dne-btn dne-btn--prev"
          style={{
            position: 'absolute',
            left: explorerUi.stepperInset,
            top: digitalClockCenterY,
            transform: 'translate(-50%, -50%)',
            zIndex: 9,
          }}
        />

        <StepperButton
          theme={theme}
          direction="next"
          onClick={() => clock.onAdjust(15)}
          ariaLabel="Add 15 minutes"
          className="dne-btn dne-btn--next"
          style={{
            position: 'absolute',
            right: explorerUi.stepperInset,
            top: digitalClockCenterY,
            transform: 'translate(50%, -50%)',
            zIndex: 9,
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: digitalClockTop,
            height: explorerUi.digitalClockAreaHeight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: explorerUi.digitalClockTextGap,
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: 8,
          }}
        >
          <span ref={clock.digitalHourRef} style={digitalTimeStyle}>
            {clock.hoursLabel}
          </span>
          <span style={digitalSeparatorStyle}>:</span>
          <span ref={clock.digitalMinuteRef} style={digitalTimeStyle}>
            {clock.minutesLabel}
          </span>
          <span style={digitalSeparatorStyle}>:</span>
          <span
            ref={clock.digitalSecondRef}
            style={{
              ...digitalTimeStyle,
              opacity: 0.88,
              textShadow: '0 1px 2px rgba(255,255,255,0.35)',
            }}
          >
            {String(Math.floor(clock.seconds)).padStart(2, '0')}
          </span>
          <span
            ref={clock.digitalAmpmRef}
            style={{
              fontSize: clockGeometry.digitalClockAmpmFontSize,
              lineHeight: 1,
              fontWeight: 700,
              color: theme.colors.text,
              fontFamily: theme.fonts.body,
              marginLeft: explorerUi.digitalClockAmpmMargin,
              textShadow: '0 1px 2px rgba(255,255,255,0.35)',
            }}
          >
            {clock.ampm}
          </span>
        </div>
      </div>
    </div>
  )
})

export default Clock
