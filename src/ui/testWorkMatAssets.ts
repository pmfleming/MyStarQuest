import type { TestType } from '../data/types'
import arithmetic from '../assets/themes/teenie/tests/math.svg'
import sharing from '../assets/themes/teenie/tests/sharing.svg'
import largeNumbers from '../assets/themes/teenie/tests/large-numbers.svg'
import fractions from '../assets/themes/teenie/tests/fractions.svg'
import positionalNotation from '../assets/themes/teenie/tests/positional-notation.svg'
import alphabet from '../assets/themes/teenie/tests/alphabet.svg'
import spelling from '../assets/themes/teenie/tests/spelling.svg'

export const workMatSubjects = {
  math: arithmetic,
  sharing,
  'large-numbers': largeNumbers,
  fractions,
  'positional-notation': positionalNotation,
  alphabet,
  spelling,
} satisfies Partial<Record<TestType, string>>

export type WorkMatTestType = keyof typeof workMatSubjects

export function isWorkMatTestType(value: string): value is WorkMatTestType {
  return Object.hasOwn(workMatSubjects, value)
}
