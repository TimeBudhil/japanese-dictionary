import { describe, expect, it } from 'vitest'
import { ENTRY_KINDS, entryRoute } from './entries'

describe('the per-type entries table (R42.2)', () => {
  it('has an entry for every entry type a list stores', () => {
    expect(Object.keys(ENTRY_KINDS).sort()).toEqual(['kanji', 'name', 'sentence', 'vocabulary'])
  })

  it('routes each type to its page', () => {
    expect(entryRoute({ type: 'vocabulary', id: '1358280' })).toBe('/word/1358280')
    expect(entryRoute({ type: 'kanji', id: '猫' })).toBe(`/kanji/${encodeURIComponent('猫')}`)
    expect(entryRoute({ type: 'name', id: '5002725' })).toBe('/name/5002725')
    expect(entryRoute({ type: 'sentence', id: '193344' })).toBe('/sentence/193344')
  })
})
