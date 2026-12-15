import '@testing-library/jest-dom/vitest'
import { expect, afterEach, beforeAll, afterAll } from 'vitest'
import { cleanup } from '@testing-library/react'
import * as axeMatchers from 'vitest-axe/matchers'
import { server } from './server'

expect.extend(axeMatchers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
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
