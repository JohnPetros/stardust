import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const SCRIPT_PATH = fileURLToPath(new URL('../check-test-integrity.mjs', import.meta.url))
const SOURCE_PATH = 'apps/server/src/rest/controllers/ValueController.ts'
const TEST_PATH = 'apps/server/src/rest/controllers/tests/ValueController.test.ts'

test('accepts canonical and colocated Web browser test directories', async () => {
  const repositoryRoot = await createRepositoryFixture()
  try {
    for (const testPath of [
      'apps/web/tests/auth/pages/sign-up.page.test.ts',
      'apps/web/tests/reporting/layouts/feedback-dialog.layout.test.ts',
      'apps/web/tests/auth/endpoints/confirm-email.endpoint.test.ts',
      'apps/web/src/app/api/auth/sign-up/tests/route.test.ts',
    ]) {
      await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
      await writeFile(
        path.join(repositoryRoot, testPath),
        "test('preserves the route contract', () => expect(true).toBe(true))\n",
      )
    }
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.errors, [])
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

async function runGit(argumentsList, cwd) {
  await execFileAsync('git', argumentsList, { cwd })
}

async function createRepositoryFixture() {
  const repositoryRoot = await mkdtemp(path.join(tmpdir(), 'stardust-test-integrity-'))
  await runGit(['init', '--initial-branch=main'], repositoryRoot)
  await runGit(['config', 'user.email', 'test@example.com'], repositoryRoot)
  await runGit(['config', 'user.name', 'Test Integrity'], repositoryRoot)
  await mkdir(path.dirname(path.join(repositoryRoot, SOURCE_PATH)), { recursive: true })
  await mkdir(path.dirname(path.join(repositoryRoot, TEST_PATH)), { recursive: true })
  await writeFile(path.join(repositoryRoot, 'package.json'), '{}\n')
  await writeFile(path.join(repositoryRoot, SOURCE_PATH), 'export const value = 1\n')
  await writeFile(
    path.join(repositoryRoot, TEST_PATH),
    "import { value } from './value'\ntest('value', () => expect(value).toBe(1))\n",
  )
  await runGit(['add', '.'], repositoryRoot)
  await runGit(['commit', '-m', 'test: create baseline'], repositoryRoot)
  return repositoryRoot
}

test('passes when changed source keeps its test contract', async () => {
  const repositoryRoot = await createRepositoryFixture()
  try {
    await writeFile(path.join(repositoryRoot, SOURCE_PATH), 'export const value = 2\n')
    await writeFile(
      path.join(repositoryRoot, TEST_PATH),
      "import { value } from './value'\ntest('value', () => expect(value).toBe(2))\n",
    )
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.errors, [])
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('allows removing an obsolete test but still requires coverage for changed source', async () => {
  const repositoryRoot = await createRepositoryFixture()
  try {
    await writeFile(path.join(repositoryRoot, SOURCE_PATH), 'export const value = 2\n')
    await unlink(path.join(repositoryRoot, TEST_PATH))
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.equal(result.status, 'failed')
        assert.doesNotMatch(result.errors.join('\n'), /test file was removed/)
        assert.match(result.warnings.join('\n'), /no changed test found/)
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('does not require corresponding tests for excluded source files', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const excludedSourcePaths = [
    'apps/server/src/index.ts',
    'apps/server/src/types/Value.ts',
    'apps/server/src/fixtures/ValueFixture.ts',
    'apps/server/src/mocks/ValueMock.ts',
    'apps/server/src/generated/Value.ts',
    'apps/server/src/entities/fakers/ValueFaker.ts',
  ]
  try {
    await Promise.all(
      excludedSourcePaths.map(async (excludedSourcePath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, excludedSourcePath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, excludedSourcePath),
          'export const value = 2\n',
        )
      }),
    )
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.warnings, [])
    assert.deepEqual(result.testableSourcePaths, [])
    assert.deepEqual(result.excludedSourcePaths, [...excludedSourcePaths].sort())
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('fails when a test is outside the allowed workspace locations', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const forbiddenTestPaths = ['apps/server/src/config/tests/value.test.ts']
  try {
    await Promise.all(
      forbiddenTestPaths.map(async (forbiddenTestPath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, forbiddenTestPath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, forbiddenTestPath),
          "test('value', () => expect(true).toBe(true))\n",
        )
      }),
    )
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
        cwd: repositoryRoot,
      }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.equal(result.status, 'failed')
        assert.deepEqual(result.forbiddenTestPaths, [...forbiddenTestPaths].sort())
        assert.match(result.errors.join('\n'), /outside allowed test locations/)
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('rejects dedicated tests for constants, providers, fixtures and clients', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const forbiddenTestPaths = [
    'apps/web/src/constants/tests/client-env.test.ts',
    'apps/server/src/rest/controllers/tests/StorageProvider.test.ts',
    'apps/server/src/tests/hono/routes/fixtures/AccountFactory.test.ts',
    'apps/web/src/rest/next/tests/NextRestClient.test.ts',
  ]
  try {
    await Promise.all(
      forbiddenTestPaths.map(async (forbiddenTestPath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, forbiddenTestPath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, forbiddenTestPath),
          "test('value', () => expect(true).toBe(true))\n",
        )
      }),
    )
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
        cwd: repositoryRoot,
      }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.equal(result.status, 'failed')
        assert.deepEqual(result.forbiddenTestPaths, [...forbiddenTestPaths].sort())
        assert.match(result.errors.join('\n'), /outside allowed test locations/)
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('accepts a colocated view test inside contexts tests and pairs it with the changed source', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const sourcePath = 'apps/web/src/ui/global/contexts/ToastContext/Toast/ToastView.tsx'
  const testPath =
    'apps/web/src/ui/global/contexts/ToastContext/Toast/tests/ToastView.test.tsx'
  try {
    await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
    await writeFile(path.join(repositoryRoot, sourcePath), 'export const ToastView = 1\n')
    await writeFile(
      path.join(repositoryRoot, testPath),
      "test('renders the toast', () => expect(true).toBe(true))\n",
    )
    await runGit(['add', '.'], repositoryRoot)
    await runGit(['commit', '-m', 'test: add toast baseline'], repositoryRoot)
    await writeFile(path.join(repositoryRoot, sourcePath), 'export const ToastView = 2\n')
    await writeFile(
      path.join(repositoryRoot, testPath),
      "test('renders the toast', () => expect(true).toBe(true))\ntest('closes the toast', () => expect(true).toBe(true))\n",
    )
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.forbiddenTestPaths, [])
    assert.deepEqual(result.errors, [])
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('accepts a context provider hook test while provider tests stay forbidden', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const sourcePath =
    'apps/web/src/ui/space/contexts/SpaceContext/useSpaceContextProvider.ts'
  const testPath =
    'apps/web/src/ui/space/contexts/SpaceContext/tests/useSpaceContextProvider.test.ts'
  try {
    await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
    await writeFile(path.join(repositoryRoot, sourcePath), 'export const value = 1\n')
    await writeFile(
      path.join(repositoryRoot, testPath),
      "test('provides the value', () => expect(true).toBe(true))\n",
    )
    await runGit(['add', '.'], repositoryRoot)
    await runGit(['commit', '-m', 'test: add provider hook baseline'], repositoryRoot)
    await writeFile(path.join(repositoryRoot, sourcePath), 'export const value = 2\n')
    await writeFile(
      path.join(repositoryRoot, testPath),
      "test('provides the value', () => expect(true).toBe(true))\ntest('keeps the value', () => expect(true).toBe(true))\n",
    )
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.forbiddenTestPaths, [])
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('still rejects provider, fixture and unrecognized tests inside contexts', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const forbiddenTestPaths = [
    'apps/web/src/ui/global/contexts/ToastContext/tests/ToastProvider.test.tsx',
    'apps/web/src/ui/global/contexts/ToastContext/tests/fixtures/ToastFixture.test.tsx',
    'apps/web/src/ui/global/contexts/ToastContext/Toast/ToastView.test.tsx',
  ]
  try {
    await Promise.all(
      forbiddenTestPaths.map(async (forbiddenTestPath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, forbiddenTestPath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, forbiddenTestPath),
          "test('value', () => expect(true).toBe(true))\n",
        )
      }),
    )
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
        cwd: repositoryRoot,
      }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.equal(result.status, 'failed')
        assert.deepEqual(result.forbiddenTestPaths, [...forbiddenTestPaths].sort())
        assert.match(result.errors.join('\n'), /outside allowed test locations/)
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('allows RPC action and AI tool test locations', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const allowedSourcePaths = [
    'apps/web/src/rpc/actions/ValueAction.ts',
    'apps/server/src/ai/lesson/tools/ValueTool.ts',
  ]
  const allowedTestPaths = [
    'apps/web/src/rpc/actions/tests/value.test.ts',
    'apps/server/src/ai/lesson/tools/tests/value.test.ts',
    'apps/server/src/tests/hono/routes/value/ValueRoute.test.ts',
    'apps/server/src/tests/inngest/functions/lesson/ValueFunction.test.ts',
  ]
  try {
    await Promise.all(
      allowedSourcePaths.map(async (allowedSourcePath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, allowedSourcePath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, allowedSourcePath),
          'export const value = 2\n',
        )
      }),
    )
    await Promise.all(
      allowedTestPaths.map(async (allowedTestPath) => {
        await mkdir(path.dirname(path.join(repositoryRoot, allowedTestPath)), {
          recursive: true,
        })
        await writeFile(
          path.join(repositoryRoot, allowedTestPath),
          "test('value', () => expect(true).toBe(true))\n",
        )
      }),
    )
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    const result = JSON.parse(stdout)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.forbiddenTestPaths, [])
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

for (const testPath of [
  'apps/server/src/app/hono/tests/HonoApp.test.ts',
  'apps/server/src/queue/inngest/functions/tests/InngestFunctionsAssembly.test.ts',
]) {
  test(`accepts the exact recognized infrastructure directory: ${testPath}`, async () => {
    const repositoryRoot = await createRepositoryFixture()
    try {
      await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
      await writeFile(
        path.join(repositoryRoot, testPath),
        "test('contract', () => expect(true).toBe(true))\n",
      )
      const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
        cwd: repositoryRoot,
      })
      const result = JSON.parse(stdout)
      assert.equal(result.status, 'passed')
      assert.deepEqual(result.errors, [])
      assert.deepEqual(result.forbiddenTestPaths, [])
    } finally {
      await rm(repositoryRoot, { force: true, recursive: true })
    }
  })
}

for (const testPath of [
  'apps/server/src/infrastructure/arbitrary/tests/Value.test.ts',
  'apps/server/src/app/hono/helpers/tests/Value.test.ts',
  'apps/server/src/queue/inngest/functions/helpers/tests/Value.test.ts',
]) {
  test(`rejects unrecognized infrastructure directories: ${testPath}`, async () => {
    const repositoryRoot = await createRepositoryFixture()
    try {
      await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
      await writeFile(
        path.join(repositoryRoot, testPath),
        "test('contract', () => expect(true).toBe(true))\n",
      )
      await assert.rejects(
        execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
        (error) => {
          const result = JSON.parse(error.stdout)
          assert.equal(result.status, 'failed')
          assert.deepEqual(result.forbiddenTestPaths, [testPath])
          assert.match(result.errors.join('\n'), /outside allowed test locations/)
          return true
        },
      )
    } finally {
      await rm(repositoryRoot, { force: true, recursive: true })
    }
  })
}

// Crew was removed: its former test directories are ordinary paths again.
const FORMER_CREW_AGENT_ROOT = 'apps/crew/src/mastra/agents/e2e-tester'
const FORMER_CREW_TEST_PATHS = [
  'apps/crew/src/middlewares/tests/error-middleware.test.ts',
  'apps/crew/src/mastra/workflows/tests/e2e-test-workflow.test.ts',
  `${FORMER_CREW_AGENT_ROOT}/controllers/tests/e2e-tester-create-run-controller.test.ts`,
  `${FORMER_CREW_AGENT_ROOT}/browser/tests/browser-session.test.ts`,
  `${FORMER_CREW_AGENT_ROOT}/evals/fakers/tests/e2e-test-faker.test.ts`,
  `${FORMER_CREW_AGENT_ROOT}/evals/helpers/tests/e2e-eval-helper.test.ts`,
  `${FORMER_CREW_AGENT_ROOT}/tests/e2e-tester.test.ts`,
]

test('rejects every test directory that only the removed Crew app allowed', async () => {
  const repositoryRoot = await createRepositoryFixture()
  try {
    for (const testPath of FORMER_CREW_TEST_PATHS) {
      await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
      await writeFile(
        path.join(repositoryRoot, testPath),
        "test('contract', () => expect(true).toBe(true))\n",
      )
    }
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.equal(result.status, 'failed')
        assert.deepEqual(
          [...result.forbiddenTestPaths].sort(),
          [...FORMER_CREW_TEST_PATHS].sort(),
        )
        assert.equal(
          result.errors.filter((message) =>
            /outside allowed test locations/.test(message),
          ).length,
          FORMER_CREW_TEST_PATHS.length,
        )
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

for (const testPath of FORMER_CREW_TEST_PATHS) {
  test(`rejects a test in a former Crew directory: ${testPath}`, async () => {
    const repositoryRoot = await createRepositoryFixture()
    try {
      await mkdir(path.dirname(path.join(repositoryRoot, testPath)), { recursive: true })
      await writeFile(
        path.join(repositoryRoot, testPath),
        "test('contract', () => expect(true).toBe(true))\n",
      )
      await assert.rejects(
        execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
        (error) => {
          const result = JSON.parse(error.stdout)
          assert.equal(result.status, 'failed')
          assert.deepEqual(result.forbiddenTestPaths, [testPath])
          assert.match(result.errors.join('\n'), /outside allowed test locations/)
          return true
        },
      )
    } finally {
      await rm(repositoryRoot, { force: true, recursive: true })
    }
  })
}

test('accepts the command line tool tests only in its listed locations', async () => {
  const repositoryRoot = await createRepositoryFixture()
  try {
    for (const testPath of [
      'apps/backoffice-cli/src/cli/commands/space/tests/ListStarsCommand.test.ts',
      'apps/backoffice-cli/src/cli/commander/tests/CommanderApp.test.ts',
      'apps/backoffice-cli/src/rest/services/tests/BackofficeService.test.ts',
      'apps/backoffice-cli/src/storage/tests/PrivateStorage.test.ts',
      'apps/backoffice-cli/src/terminal/tests/Terminal.test.ts',
      'apps/backoffice-cli/src/tests/commander/commands/auth/LoginCommand.test.ts',
    ]) {
      await writeRepositoryFile(
        repositoryRoot,
        testPath,
        "test('preserves the command contract', () => expect(true).toBe(true))\n",
      )
    }
    const { stdout } = await execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: repositoryRoot,
    })
    assert.deepEqual(JSON.parse(stdout).errors, [])

    await writeRepositoryFile(
      repositoryRoot,
      'apps/backoffice-cli/src/tests/commander/CommanderApp.test.ts',
      "test('saves a plan', () => expect(true).toBe(true))\n",
    )
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.deepEqual(result.forbiddenTestPaths, [
          'apps/backoffice-cli/src/tests/commander/CommanderApp.test.ts',
        ])
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

test('requires a test when a command of the tool changes', async () => {
  const repositoryRoot = await createRepositoryFixture()
  const commandPath = 'apps/backoffice-cli/src/cli/commands/space/ListStarsCommand.ts'
  try {
    await writeRepositoryFile(repositoryRoot, commandPath, 'export const value = 2\n')
    await assert.rejects(
      execFileAsync(process.execPath, [SCRIPT_PATH, '--json'], { cwd: repositoryRoot }),
      (error) => {
        const result = JSON.parse(error.stdout)
        assert.deepEqual(result.testableSourcePaths, [commandPath])
        assert.match(result.warnings.join('\n'), /no changed test found/)
        return true
      },
    )
  } finally {
    await rm(repositoryRoot, { force: true, recursive: true })
  }
})

async function writeRepositoryFile(repositoryRoot, filePath, content) {
  await mkdir(path.dirname(path.join(repositoryRoot, filePath)), { recursive: true })
  await writeFile(path.join(repositoryRoot, filePath), content)
}
