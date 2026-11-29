import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import profiles from '../../../src/data/teeniepingProfiles.json'
import coverage from '../../../docs/assets/teenieping-coverage.json'

describe('Teenieping season and prequel coverage', () => {
  it('provides a complete playable card for every audited roster entry', () => {
    const catalog = new Map(profiles.map((profile) => [profile.id, profile]))
    expect(catalog.size).toBe(profiles.length)
    expect(new Set(coverage.roster.map((row) => row.scope))).toEqual(
      new Set(coverage.scope)
    )
    for (const row of coverage.roster) {
      const profile = catalog.get(row.profileId)
      expect(profile, `${row.scope}: ${row.name}`).toBeDefined()
      if (!profile) continue
      expect(profile.identity).toBe(row.identity)
      const portrait = profile.portraitId ?? profile.id
      for (const id of [
        portrait,
        ...['looks', 'prop', 'theme', 'magic'].map(
          (category) => `${category}/${profile.id}`
        ),
      ]) {
        const path = resolve('src/assets/teenie', `${id}.webp`)
        expect(existsSync(path), id).toBe(true)
        const bytes = readFileSync(path)
        expect(bytes.toString('ascii', 0, 4), id).toBe('RIFF')
        expect(bytes.toString('ascii', 8, 12), id).toBe('WEBP')
      }
      expect(Object.keys(profile.clues).sort()).toEqual([
        'looks',
        'magic',
        'prop',
        'theme',
      ])
      expect(
        Object.values(profile.clues).every((clue) => clue.trim().length > 0)
      ).toBe(true)
    }
  })

  it('keeps the masked form out of Onlyping distractors and distinguishes Trueping from Truthping', () => {
    const find = (id: string) => profiles.find((profile) => profile.id === id)!
    expect(find('mask').identity).toBe(find('only').identity)
    expect(find('truth').identity).not.toBe(find('true').identity)
    expect(find('shelly').clues.magic).toBe('Transform into a mermaid')
    expect(find('choruspings').clues.magic).toContain('Summoned')
  })
})
