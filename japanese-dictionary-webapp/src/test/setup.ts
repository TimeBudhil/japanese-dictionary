import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { expect, afterEach, beforeAll, afterAll } from 'vitest'
import { cleanup } from '@testing-library/react'
import * as axeMatchers from 'vitest-axe/matchers'
import { server } from './server'
import { closeListsDb } from '../lists/store'

expect.extend(axeMatchers)

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
  encodeFormDataBodies()
})
afterEach(async () => {
  cleanup()
  await new Promise<void>((done) => {
    closeListsDb()
    const req = indexedDB.deleteDatabase('jd-lists')
    req.onsuccess = req.onerror = req.onblocked = () => done()
  })
  server.resetHandlers()
})
afterAll(() => server.close())

// jsdom has no canvas: give the drawing pad a no-op 2D context.
HTMLCanvasElement.prototype.getContext = function () {
  return new Proxy({}, { get: () => () => undefined, set: () => true }) as unknown as CanvasRenderingContext2D
} as unknown as HTMLCanvasElement['getContext']

// jsdom reports <ruby> as display: ruby, which the accessible-name computation treats as a block and
// separates with a space ("食 べない"). Browsers treat it as inline, so name it that way in tests.
const rubyStyle = document.createElement('style')
rubyStyle.textContent = 'ruby { display: inline; }'
document.head.appendChild(rubyStyle)

// jsdom's FormData and File are not the ones Node's fetch understands (the request fails with a
// content-length mismatch), so encode a FormData body as multipart by hand before it reaches fetch.
// It wraps the fetch MSW has patched in, so it is installed after the server starts.
function encodeFormDataBodies() {
  const mswFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    if (!(init?.body instanceof FormData)) return mswFetch(input, init)
    const boundary = `----test${Math.random().toString(16).slice(2)}`
    const parts: BlobPart[] = []
    for (const [name, value] of init.body.entries()) {
      const filename = typeof value === 'string' ? '' : `; filename="${value.name}"`
      parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"${filename}\r\n\r\n`)
      parts.push(typeof value === 'string' ? value : await new Promise<ArrayBuffer>((done) => {
        const reader = new FileReader()
        reader.onload = () => done(reader.result as ArrayBuffer)
        reader.readAsArrayBuffer(value)
      }))
      parts.push('\r\n')
    }
    parts.push(`--${boundary}--\r\n`)
    const body = new Uint8Array(await new Blob(parts).arrayBuffer())
    return mswFetch(input, { ...init, body, headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` } })
  }
}
