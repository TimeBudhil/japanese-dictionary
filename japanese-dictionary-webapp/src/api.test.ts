import { describe, expect, it } from 'vitest'
import { getKanjiByChars, getNamesByIds, getSentencesByIds, getWordsByIds } from './api'

/** The four batch id reads (D177) through the MSW handlers: order, retired entries, unknown ids, the 100 cap. */
describe('batch id reads', () => {
  it('returns words in the requested order, retired ones too, and leaves out unknown ids', async () => {
    const words = await getWordsByIds([1358280, 999999999, 1000030])
    expect(words.map((w) => w.entSeq)).toEqual([1358280, 1000030])
    expect(words[1].kanji).toEqual(['廃語'])
  })

  it('returns kanji by character in the requested order and leaves out unknown ones', async () => {
    const kanji = await getKanjiByChars(['猫', 'あ', '食'])
    expect(kanji.map((k) => k.character)).toEqual(['猫', '食'])
  })

  it('returns names in the requested order and leaves out unknown ids', async () => {
    const names = await getNamesByIds([5002725, 999999999, 5543705])
    expect(names.map((n) => n.entSeq)).toEqual([5002725, 5543705])
  })

  it('returns sentences in the requested order and leaves out unknown ids', async () => {
    const sentences = await getSentencesByIds([193344, 999999999, 170682])
    expect(sentences.map((s) => s.id)).toEqual([193344, 170682])
  })

  it('gives an empty list without a request for no ids', async () => {
    expect(await getWordsByIds([])).toEqual([])
    expect(await getKanjiByChars([])).toEqual([])
  })

  it('rejects 101 ids, as the services answer 400', async () => {
    const ids = Array.from({ length: 101 }, (_, i) => i + 1)
    await expect(getWordsByIds(ids)).rejects.toThrow('HTTP 400')
    await expect(getNamesByIds(ids)).rejects.toThrow('HTTP 400')
    await expect(getSentencesByIds(ids)).rejects.toThrow('HTTP 400')
    await expect(getKanjiByChars(Array.from({ length: 101 }, () => '日'))).rejects.toThrow('HTTP 400')
  })
})
