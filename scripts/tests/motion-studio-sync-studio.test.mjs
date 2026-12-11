import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'

import {
  applySync,
  findStudioHome,
  planSync,
  sameContent,
} from '../../packages/motion-studio/scripts/sync-studio.mjs'

const PROJECT = 'aurora'
let root
let projectsDir
let studioHome

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function repoFile(rel, content) {
  write(join(projectsDir, PROJECT, rel), content)
}

function studioFile(rel, content) {
  write(join(studioHome, PROJECT, rel), content)
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sync-studio-'))
  projectsDir = join(root, 'projects')
  studioHome = join(root, 'studio')
  mkdirSync(studioHome)
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

test('push lists new, changed and deleted files without writing', () => {
  repoFile('index.html', '<main>new</main>')
  repoFile('compositions/hangar.html', 'hangar')
  studioFile('index.html', '<main>old</main>')
  studioFile('assets/images/old.png', 'old')

  const plan = planSync({ direction: 'push', project: PROJECT, projectsDir, studioHome })

  assert.deepEqual(plan.added, ['compositions/hangar.html'])
  assert.deepEqual(plan.changed, ['index.html'])
  assert.deepEqual(plan.removed, ['assets/images/old.png'])
  assert.equal(
    readFileSync(join(studioHome, PROJECT, 'index.html'), 'utf8'),
    '<main>old</main>',
  )
  assert.ok(existsSync(join(studioHome, PROJECT, 'assets/images/old.png')))
})

test('push with apply mirrors the repository into the app copy', () => {
  repoFile('index.html', '<main>new</main>')
  repoFile('compositions/hangar.html', 'hangar')
  studioFile('index.html', '<main>old</main>')
  studioFile('assets/images/old.png', 'old')

  applySync(
    planSync({
      direction: 'push',
      project: `projects/${PROJECT}/`,
      projectsDir,
      studioHome,
    }),
  )

  assert.equal(
    readFileSync(join(studioHome, PROJECT, 'index.html'), 'utf8'),
    '<main>new</main>',
  )
  assert.equal(
    readFileSync(join(studioHome, PROJECT, 'compositions/hangar.html'), 'utf8'),
    'hangar',
  )
  assert.ok(!existsSync(join(studioHome, PROJECT, 'assets/images/old.png')))
  const again = planSync({ direction: 'push', project: PROJECT, projectsDir, studioHome })
  assert.deepEqual([again.added, again.changed, again.removed], [[], [], []])
})

test('caches, renders and artifacts are neither copied nor deleted', () => {
  repoFile('index.html', 'same')
  repoFile('renders/video.mp4', 'render')
  repoFile('.hyperframes/artifacts/check.json', '{}')
  studioFile('index.html', 'same')
  studioFile('.thumbnails/frame.jpg', 'thumb')
  studioFile('.waveform-cache/music.json', '[]')
  studioFile('.creating-abc/index.html', 'partial')

  const plan = planSync({ direction: 'push', project: PROJECT, projectsDir, studioHome })

  assert.deepEqual([plan.added, plan.changed, plan.removed], [[], [], []])
})

test('push includes assets/shared so the app sees the shared art', () => {
  repoFile('index.html', 'same')
  repoFile('assets/shared/images/panda.png', 'panda')
  studioFile('index.html', 'same')

  const plan = planSync({ direction: 'push', project: PROJECT, projectsDir, studioHome })

  assert.deepEqual(plan.added, [join('assets', 'shared', 'images', 'panda.png')])
})

test('pull never copies or deletes assets/shared and reports the app edits there', () => {
  repoFile('index.html', 'old')
  repoFile('assets/shared/images/panda.png', 'panda')
  repoFile('assets/shared/images/rocket.png', 'rocket')
  studioFile('index.html', 'edited in the app')
  studioFile('assets/shared/images/panda.png', 'panda redrawn in the app')
  studioFile('assets/shared/images/new.png', 'drawn only in the app')

  const plan = planSync({ direction: 'pull', project: PROJECT, projectsDir, studioHome })
  applySync(plan)

  assert.deepEqual(plan.changed, ['index.html'])
  assert.deepEqual(plan.removed, [])
  assert.deepEqual(plan.added, [])
  assert.deepEqual(plan.sharedEdits, [
    join('assets', 'shared', 'images', 'new.png'),
    join('assets', 'shared', 'images', 'panda.png'),
  ])
  assert.ok(!existsSync(join(projectsDir, PROJECT, 'assets/shared/images/new.png')))
  assert.equal(
    readFileSync(join(projectsDir, PROJECT, 'assets/shared/images/panda.png'), 'utf8'),
    'panda',
  )
  assert.ok(existsSync(join(projectsDir, PROJECT, 'assets/shared/images/rocket.png')))
  assert.equal(
    readFileSync(join(projectsDir, PROJECT, 'index.html'), 'utf8'),
    'edited in the app',
  )
})

test('rejects a project missing from the repository or, on a pull, from the app', () => {
  assert.throws(
    () => planSync({ direction: 'push', project: PROJECT, projectsDir, studioHome }),
    /Not a project in the repository/,
  )
  repoFile('index.html', 'here')
  assert.throws(
    () => planSync({ direction: 'pull', project: PROJECT, projectsDir, studioHome }),
    /The desktop app has no project named aurora/,
  )
})

test('sameContent compares sizes before contents', () => {
  write(join(root, 'a.txt'), 'abc')
  write(join(root, 'b.txt'), 'abcd')
  write(join(root, 'c.txt'), 'abd')
  write(join(root, 'd.txt'), 'abc')

  assert.equal(sameContent(join(root, 'a.txt'), join(root, 'b.txt')), false)
  assert.equal(sameContent(join(root, 'a.txt'), join(root, 'c.txt')), false)
  assert.equal(sameContent(join(root, 'a.txt'), join(root, 'd.txt')), true)
})

test('findStudioHome prefers HYPERFRAMES_STUDIO_DIR, then the local home', () => {
  const home = join(root, 'home')
  mkdirSync(join(home, '.hyperframes-studio'), { recursive: true })
  const windowsUsers = join(root, 'missing')

  assert.equal(
    findStudioHome({ env: { HYPERFRAMES_STUDIO_DIR: '/custom' }, home, windowsUsers }),
    '/custom',
  )
  assert.equal(
    findStudioHome({ env: {}, home, windowsUsers }),
    join(home, '.hyperframes-studio'),
  )
})

test('findStudioHome falls back to the single Windows user with a Studio home', () => {
  const home = join(root, 'home')
  const windowsUsers = join(root, 'Users')
  mkdirSync(join(windowsUsers, 'petros', '.hyperframes-studio'), { recursive: true })
  mkdirSync(join(windowsUsers, 'Public'), { recursive: true })

  assert.equal(
    findStudioHome({ env: {}, home, windowsUsers }),
    join(windowsUsers, 'petros', '.hyperframes-studio'),
  )

  mkdirSync(join(windowsUsers, 'other', '.hyperframes-studio'), { recursive: true })
  assert.throws(
    () => findStudioHome({ env: {}, home, windowsUsers }),
    /Several Studio homes found/,
  )
})

test('findStudioHome fails when there is no Studio home', () => {
  assert.throws(
    () =>
      findStudioHome({
        env: {},
        home: join(root, 'home'),
        windowsUsers: join(root, 'missing'),
      }),
    /Studio home not found/,
  )
})
