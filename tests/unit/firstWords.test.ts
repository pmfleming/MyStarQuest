import { expect, it, vi } from 'vitest'
import { generateAlphabetProblem } from '../../src/data/alphabetProblems'
import { getPictureWordImage } from '../../src/data/pictureWordSets'
import { SPELLING_WORD_SETS } from '../../src/data/spellingAssets'

const { firstWords, ...otherSets } = SPELLING_WORD_SETS

it('has a new picture word for every letter of the alphabet', () => {
  const existing = new Set(
    Object.values(otherSets)
      .flat()
      .map(({ name }) => name.toLowerCase())
  )
  // Mixed alphabet pictures list multiple subjects in each file name.
  for (const path of Object.keys(
    import.meta.glob('../../src/assets/alphabet/*.{webp,svg}')
  )) {
    const subjects = path
      .split('/')
      .pop()!
      .replace(/\.[^.]+$/, '')
    for (const subject of subjects.split(/[-,]/)) {
      existing.add(subject.trim().toLowerCase())
    }
  }
  expect(new Set(firstWords.map(({ name }) => name[0]))).toEqual(
    new Set('abcdefghijklmnopqrstuvwxyz')
  )
  expect(firstWords).toHaveLength(50)
  expect(new Set(firstWords.map(({ name }) => name)).size).toBe(50)
  expect(new Set(firstWords.map(({ image }) => image)).size).toBe(50)
  for (const { name, image } of firstWords) {
    expect(existing.has(name.toLowerCase()), name).toBe(false)
    expect(image).toBeTruthy()
  }
})

it('gives every word a matching picture in each theme', () => {
  for (const { name, image } of firstWords) {
    for (const theme of ['teenie', 'princess'] as const) {
      expect(getPictureWordImage(image, theme)).toContain(
        `/${theme}/${name}.webp`
      )
    }
  }
})

it('matches each spelling picture to its first letter', () => {
  const random = vi.spyOn(Math, 'random')
  try {
    for (const [index, { name, image }] of firstWords.entries()) {
      random.mockReturnValueOnce((index + 0.5) / firstWords.length)
      const problem = generateAlphabetProblem('firstWords', 'first')
      expect(problem.image).toBe(image)
      expect(problem.letter).toBe(name.charAt(0).toUpperCase())
      expect(problem.choices).toContain(problem.letter)
    }
  } finally {
    random.mockRestore()
  }
})
