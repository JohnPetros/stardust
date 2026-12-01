import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'

const integrationTests = [
  'src/controllers/tests/**/*.test.ts',
  'src/mastra/agents/*/controllers/tests/**/*.test.ts',
]

// Real Chromium against local servers: run on demand, not in the unit project.
const browserTests = ['src/mastra/agents/*/browser/tests/**/*.browser.test.ts']

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src/', import.meta.url)),
    },
  },
  test: {
    globals: true,
    root: './',
    env: {
      CREW_ENV: 'dev',
      CREW_DATABASE_URL: 'postgres://crew:crew@localhost:5433/crew',
      ANTHROPIC_API_KEY: 'test-anthropic-key',
      COMPOSIO_API_KEY: 'test-composio-key',
      PR_REVIEWER_API_KEY: 'test-pr-reviewer-key-with-at-least-32-chars',
      E2E_TESTER_API_KEY: 'test-e2e-tester-key-with-at-least-32-chars',
      USER_EXPLORER_PASSWORD: 'test-explorer-password',
      COMPOSIO_USER_ID: 'test-composio-user',
      COMPOSIO_GITHUB_CONNECTED_ACCOUNT_ID: 'test-connected-account',
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: [
            '**/node_modules/**',
            'src/mastra/agents/*/tests/**',
            ...integrationTests,
            ...browserTests,
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: integrationTests,
          fileParallelism: false,
          hookTimeout: 180_000,
          testTimeout: 60_000,
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: browserTests,
          fileParallelism: false,
          hookTimeout: 60_000,
          testTimeout: 180_000,
        },
      },
    ],
  },
})
