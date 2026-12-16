import { buildBackup, parseBackup, planMerge } from './backup'
import type { DeviceList } from './store'

const withReport: DeviceList = {
  id: 'a',
  name: 'Imported',
  entries: [{ type: 'vocabulary', id: '1358280' }],
  createdAt: 5,
  importReport: {
    imported: 1,
    issues: [
      { line: 2, cells: ['存在しない'], reason: 'none' },
      { line: 3, cells: ['はし', 'bridge'], reason: 'ambiguous' },
    ],
  },
}
const plain: DeviceList = { id: 'b', name: 'Plain', entries: [], createdAt: 6 }

describe('backup round trip (R17.6)', () => {
  it('keeps a list import report, so the restored lists are identical', () => {
    expect(parseBackup(buildBackup([withReport, plain]))).toEqual([withReport, plain])
  })

  it('Merge keeps the import report on the restored copy', () => {
    const [copy] = planMerge([{ ...plain, name: 'Imported' }], parseBackup(buildBackup([withReport])))
    expect(copy.name).not.toBe('Imported')
    expect(copy.importReport).toEqual(withReport.importReport)
  })

  it('drops a malformed import report rather than refusing the file', () => {
    const text = JSON.stringify({
      app: 'japanese-dictionary-lists',
      version: 1,
      lists: [{ ...plain, importReport: { imported: 'many', issues: [{ line: 'x' }] } }],
    })
    expect(parseBackup(text)).toEqual([plain])
  })
})
