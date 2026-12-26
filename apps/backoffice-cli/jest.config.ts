import type { Config } from 'jest'

const config: Config = {
  displayName: 'backoffice-cli',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/**/tests/**/*.test.ts'],
  // `src/tests` needs the Server and the database: see `jest.integration.config.ts`.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/tests/'],
  clearMocks: true,
  testTimeout: 30000,
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@stardust/core/([^/]+)/([^/]+)/fakers$':
      '<rootDir>/../../packages/core/src/$1/domain/$2/fakers/index.ts',
  },
  transform: {
    // Types are checked by `check:types`; Jest only transpiles to CommonJS.
    '^.+\\.ts$': [
      'ts-jest',
      {
        diagnostics: false,
        tsconfig: { module: 'commonjs', moduleResolution: 'node10' },
      },
    ],
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/**/tests/**',
    '!src/**/index.ts',
    '!src/**/types/**',
  ],
  coverageReporters: ['json-summary', 'text-summary', ['lcov', { projectRoot: '../..' }]],
  coverageDirectory: 'coverage',
}

export default config
