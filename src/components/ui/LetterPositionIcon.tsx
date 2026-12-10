import heartping from '../../assets/teenie/heart.webp'
import crown from '../../assets/themes/princess/story-progress-crown.svg'
import type { LetterPosition } from '../../data/alphabetProblems'
import type { ThemeId } from '../../data/themeIds'
import './LetterPositionIcon.css'

export default function LetterPositionIcon({
  position,
  themeId,
}: {
  position: LetterPosition
  themeId: ThemeId
}) {
  const anywhere = position === 'anywhere'
  return (
    <span
      className="letter-position-icon"
      data-theme={themeId}
      aria-hidden="true"
    >
      {['A', 'B', 'C'].map((letter, index) =>
        index === (anywhere ? 1 : 0) ? (
          <span key={letter} className="letter-position-gap">
            <img
              decoding="async"
              src={themeId === 'teenie' ? heartping : crown}
              alt=""
            />
            {anywhere && <span className="letter-position-arrows">↔</span>}
          </span>
        ) : (
          <span key={letter} className="letter-position-tile">
            {letter}
          </span>
        )
      )}
    </span>
  )
}
