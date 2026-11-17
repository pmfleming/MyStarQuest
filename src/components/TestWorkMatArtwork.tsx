import { useId } from 'react'
import desk from '../assets/themes/teenie/tests/dadaping-study-desk.webp'
import { workMatSubjects, type WorkMatTestType } from '../ui/testWorkMatAssets'

/** All layers use the same square canvas, so they align even in expanded rows. */
export default function TestWorkMatArtwork({
  taskType,
}: {
  taskType: WorkMatTestType
}) {
  const handsId = useId()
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
          <path d="M259 578H320L362 688H274L258 643Z M600 585L687 605L705 670L664 685L620 673Z" />
        </clipPath>
      </defs>
      <image href={desk} width="1000" height="1000" />
      <image href={workMatSubjects[taskType]} width="1000" height="1000" />
      <image
        href={desk}
        width="1000"
        height="1000"
        clipPath={`url(#${handsId})`}
      />
    </svg>
  )
}
