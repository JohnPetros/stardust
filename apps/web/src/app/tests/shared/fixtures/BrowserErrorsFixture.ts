import { expect, test as baseTest } from '@playwright/test'

export type BrowserErrors = {
  /** Declares the errors the current scenario provokes on purpose. */
  allow: (...patterns: RegExp[]) => void
}

// Messages the application does not raise.
const ALWAYS_ALLOWED = [
  // Next dev instrumentation around a server `redirect()`.
  /Failed to execute 'measure' on 'Performance': .*negative time stamp/,
  // The browser's own network log: failures a scenario simulates and fixture files that
  // do not exist. The Next error screen does not show these either.
  /^console\.error: Failed to load resource:/,
  /^console\.error: Access to \w+ at .* has been blocked by CORS policy/,
]

/**
 * `test` of the Web journeys: it fails the scenario on an uncaught error or on a
 * `console.error` of the application or React, which is what the Next error screen shows.
 */
export const test = baseTest.extend<{ browserErrors: BrowserErrors }>({
  browserErrors: [
    async ({ context }, use) => {
      const errors: string[] = []
      const allowed = [...ALWAYS_ALLOWED]

      context.on('console', (message) => {
        if (message.type() !== 'error') return
        errors.push(`console.error: ${message.text()} @ ${message.location().url}`)
      })
      context.on('weberror', (webError) => {
        errors.push(`pageerror: ${webError.error().message}`)
      })

      await use({ allow: (...patterns) => allowed.push(...patterns) })

      const unexpected = errors.filter(
        (error) => !allowed.some((pattern) => pattern.test(error)),
      )
      expect(unexpected, 'unexpected errors reported by the browser').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
