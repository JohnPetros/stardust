import type { Config } from 'jest'

import unitConfig from './jest.config'

// The commands against a real Server and the seeded local database.
const config: Config = {
  ...unitConfig,
  displayName: 'backoffice-cli integration',
  testMatch: ['<rootDir>/src/tests/**/*.test.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  testTimeout: 60000,
  // The tests rename the same seeded stars.
  maxWorkers: 1,
}

export default config
