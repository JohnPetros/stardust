import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  createPublishedManifest,
  getPackageFileName,
  installBackofficeCli,
  parseArguments,
} from '../install-backoffice-cli.mjs'

const MANIFEST = {
  name: '@stardust/backoffice-cli',
  version: '1.2.3',
  private: true,
  bin: { stardust: 'build/main.js' },
  engines: { node: '>=22' },
  scripts: { build: 'tsup' },
  devDependencies: { '@stardust/core': 'workspace:*' },
}

function createFixture(context) {
  const root = mkdtempSync(join(tmpdir(), 'install-cli-test-'))
  context.after(() => rmSync(root, { recursive: true, force: true }))
  const app = join(root, 'apps/backoffice-cli')
  const temporary = join(root, 'temporary')
  mkdirSync(join(app, 'build'), { recursive: true })
  mkdirSync(temporary)
  writeFileSync(join(app, 'package.json'), JSON.stringify(MANIFEST))
  writeFileSync(join(app, 'build/main.js'), '#!/usr/bin/env node\n')
  writeFileSync(join(app, 'README.md'), 'not published\n')

  const commands = []
  const packaged = []
  const run = (command, argumentsList, { cwd }) => {
    commands.push([command, ...argumentsList].join(' '))
    if (argumentsList[0] !== 'pack') return
    packaged.push({
      files: readdirSync(cwd).sort(),
      build: readdirSync(join(cwd, 'build')),
      manifest: JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')),
    })
  }
  return { root, temporary, commands, packaged, run }
}

test('reads the pack-only directory and rejects unknown options', () => {
  assert.deepEqual(parseArguments([]), { help: false, packOnly: undefined })
  assert.deepEqual(parseArguments(['--', '--pack-only', 'out']), {
    help: false,
    packOnly: 'out',
  })
  assert.equal(parseArguments(['--help']).help, true)
  assert.throws(() => parseArguments(['--pack-only']), /requires a directory/)
  assert.throws(() => parseArguments(['--pack-only', '--help']), /requires a directory/)
  assert.throws(() => parseArguments(['--sudo']), /Unknown option: --sudo/)
})

test('publishes only what the installed command needs', () => {
  assert.deepEqual(createPublishedManifest(MANIFEST), {
    name: '@stardust/backoffice-cli',
    version: '1.2.3',
    bin: { stardust: 'build/main.js' },
    engines: { node: '>=22' },
    files: ['build'],
  })
  assert.equal(getPackageFileName(MANIFEST), 'stardust-backoffice-cli-1.2.3.tgz')
})

test('builds, packs, installs globally and removes the working directory', (context) => {
  const { root, temporary, commands, packaged, run } = createFixture(context)

  const packagePath = installBackofficeCli({
    rootDirectory: root,
    temporaryDirectory: temporary,
    run,
  })

  assert.equal(commands[0], 'pnpm --filter @stardust/backoffice-cli run build')
  assert.match(commands[1], /^npm pack --pack-destination /)
  assert.equal(commands[2], `npm install --global ${packagePath}`)
  assert.equal(commands.length, 3)
  assert.deepEqual(packaged[0].files, ['build', 'package.json'])
  assert.deepEqual(packaged[0].build, ['main.js'])
  assert.equal(packaged[0].manifest.devDependencies, undefined)
  assert.deepEqual(readdirSync(temporary), [])
})

test('packs into the given directory without installing', (context) => {
  const { root, temporary, commands, run } = createFixture(context)
  const destination = join(root, 'packages')

  const packagePath = installBackofficeCli({
    packOnly: destination,
    rootDirectory: root,
    temporaryDirectory: temporary,
    run,
  })

  assert.equal(packagePath, join(destination, 'stardust-backoffice-cli-1.2.3.tgz'))
  assert.equal(commands[1], `npm pack --pack-destination ${destination}`)
  assert.equal(commands.length, 2)
  assert.ok(existsSync(destination))
  assert.deepEqual(readdirSync(temporary), [])
})

test('reports a failed installation and still cleans up', (context) => {
  const { root, temporary, run } = createFixture(context)

  assert.throws(
    () =>
      installBackofficeCli({
        rootDirectory: root,
        temporaryDirectory: temporary,
        run: (command, argumentsList, options) => {
          if (argumentsList[0] === 'install') throw new Error('EACCES')
          run(command, argumentsList, options)
        },
      }),
    /EACCES\nCould not install the package/,
  )
  assert.deepEqual(readdirSync(temporary), [])
})
