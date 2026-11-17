import { useId } from 'react'
import teenieDesk from '../assets/themes/teenie/tests/dadaping-study-desk.webp'
import princessDesk from '../assets/themes/princess/tests/princess-study-desk.webp'
import type { ThemeId } from '../ui/themeOptions'
import { workMatSubjects, type WorkMatTestType } from '../ui/testWorkMatAssets'

const studyDesks = {
  teenie: {
    image: teenieDesk,
    foreground:
      'M259 578H320L362 688H274L258 643Z M600 585L687 605L705 670L664 685L620 673Z',
  },
  princess: {
    image: princessDesk,
    foreground:
      'M270 561L307 557L364 674L359 695L277 684Z M589 588L670 581L698 628L672 677L590 677Z',
  },
} satisfies Record<ThemeId, { image: string; foreground: string }>

/** All layers use the same square canvas, so they align even in expanded rows. */
export default function TestWorkMatArtwork({
  taskType,
  themeId,
}: {
  taskType: WorkMatTestType
  themeId: ThemeId
}) {
  const handsId = useId()
  const desk = studyDesks[themeId]
  return (
    <svg
      className="test-work-mat-artwork"
      viewBox="0 0 1000 1000"
      aria-hidden="true"
      focusable="false"
      data-test-type={taskType}
    >
      <defs>
        <clipPath id={handsId}>
          <path d={desk.foreground} />
        </clipPath>
      </defs>
      <image href={desk.image} width="1000" height="1000" />
      <image href={workMatSubjects[taskType]} width="1000" height="1000" />
      <image
        href={desk.image}
        width="1000"
        height="1000"
        clipPath={`url(#${handsId})`}
      />
    </svg>
  )
}
