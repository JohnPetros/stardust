// Syncs a video project between this repository and the HyperFrames desktop app.
//
// The desktop app keeps its own copy of each project in its Studio home
// (~/.hyperframes-studio, or C:\Users\<you>\.hyperframes-studio on Windows), so edits made
// in the app don't reach projects/<name>/ and edits made here don't reach the app.
//
// Usage:
//   node scripts/sync-studio.mjs push <project> [--apply]   repository -> desktop app
//   node scripts/sync-studio.mjs pull <project> [--apply]   desktop app -> repository
//
// <project> is a folder name or projects/<name>. Without --apply it only lists what would
// change. With --apply it mirrors the source: new and changed files are copied, and files
// missing from the source are deleted from the target. Caches, renders and HyperFrames
// artifacts are never synced. A pull never copies assets/shared/, whose source is shared/.
// Set HYPERFRAMES_STUDIO_DIR to override where the Studio home is.

import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const projectsDir = join(packageDir, 'projects')

const IGNORED_DIRS = new Set(['.hyperframes', '.thumbnails', '.waveform-cache', 'renders', 'node_modules', 'snapshots'])
const SHARED_DIR = join('assets', 'shared')

function fail(message) {
  console.error(message)
  process.exit(1)
}

function findStudioHome() {
  if (process.env.HYPERFRAMES_STUDIO_DIR) return process.env.HYPERFRAMES_STUDIO_DIR

  const local = join(homedir(), '.hyperframes-studio')
  if (existsSync(local)) return local

  // Under WSL the app runs on Windows, so its Studio home is in a Windows user folder.
  const windowsUsers = '/mnt/c/Users'
  if (existsSync(windowsUsers)) {
    const homes = readdirSync(windowsUsers)
      .map((user) => join(windowsUsers, user, '.hyperframes-studio'))
      .filter((dir) => {
        try {
          return statSync(dir).isDirectory()
        } catch {
          return false
        }
      })
    if (homes.length === 1) return homes[0]
    if (homes.length > 1) fail(`Several Studio homes found; set HYPERFRAMES_STUDIO_DIR to one of:\n  ${homes.join('\n  ')}`)
  }

  fail('HyperFrames Studio home not found; set HYPERFRAMES_STUDIO_DIR.')
}

function listFiles(root, { skipShared }) {
  const files = new Map()
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      const rel = relative(root, path)
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name) || entry.name.startsWith('.creating-')) continue
        if (skipShared && rel === SHARED_DIR) continue
        walk(path)
      } else if (entry.isFile()) {
        files.set(rel, path)
      }
    }
  }
  if (existsSync(root)) walk(root)
  return files
}

function hash(path) {
  return createHash('sha1').update(readFileSync(path)).digest('hex')
}

const [direction, projectArg, ...flags] = process.argv.slice(2)
const apply = flags.includes('--apply')

if (!['push', 'pull'].includes(direction) || !projectArg) {
  fail('Usage: node scripts/sync-studio.mjs <push|pull> <project> [--apply]')
}

const name = basename(projectArg.replace(/[\\/]+$/, ''))
const repoProject = join(projectsDir, name)
const studioProject = join(findStudioHome(), name)

if (!existsSync(join(repoProject, 'index.html'))) fail(`Not a project in the repository: ${repoProject}`)
if (direction === 'pull' && !existsSync(join(studioProject, 'index.html'))) {
  fail(`The desktop app has no project named ${name} in ${dirname(studioProject)}`)
}

const [source, target] = direction === 'push' ? [repoProject, studioProject] : [studioProject, repoProject]
// assets/shared/ is generated from shared/: push it so the app sees the characters, but
// never pull it back, and never delete the repository's copy on a pull.
const skipShared = direction === 'pull'
const sourceFiles = listFiles(source, { skipShared })
const targetFiles = listFiles(target, { skipShared })

const added = []
const changed = []
const removed = []
for (const [rel, path] of sourceFiles) {
  if (!targetFiles.has(rel)) added.push(rel)
  else if (hash(path) !== hash(targetFiles.get(rel))) changed.push(rel)
}
for (const rel of targetFiles.keys()) if (!sourceFiles.has(rel)) removed.push(rel)

const label = direction === 'push' ? 'repository -> desktop app' : 'desktop app -> repository'
console.log(`${name}: ${label}`)
console.log(`  from ${source}`)
console.log(`  to   ${target}`)

if (direction === 'pull') {
  const sharedEdits = [...listFiles(studioProject, { skipShared: false }).keys()].filter((rel) =>
    rel.startsWith(SHARED_DIR + sep),
  )
  const repoShared = listFiles(join(repoProject, SHARED_DIR), { skipShared: false })
  const touched = sharedEdits.filter((rel) => {
    const repoPath = repoShared.get(relative(SHARED_DIR, rel))
    return !repoPath || hash(repoPath) !== hash(join(studioProject, rel))
  })
  if (touched.length > 0) {
    console.log(`\n  Not pulled: the app's copy differs in ${SHARED_DIR}${sep}. Edit those files in shared/ instead:`)
    for (const rel of touched) console.log(`    ${rel}`)
  }
}

if (added.length + changed.length + removed.length === 0) {
  console.log('\n  Already in sync.')
  process.exit(0)
}

for (const [title, list] of [
  ['New', added],
  ['Changed', changed],
  ['Deleted from the target', removed],
]) {
  if (list.length === 0) continue
  console.log(`\n  ${title}:`)
  for (const rel of list.sort()) console.log(`    ${rel}`)
}

if (!apply) {
  console.log(`\n  Dry run: nothing written. Run again with --apply to ${direction}.`)
  process.exit(0)
}

for (const rel of [...added, ...changed]) {
  const to = join(target, rel)
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(sourceFiles.get(rel), to)
}
for (const rel of removed) rmSync(join(target, rel))

console.log(`\n  Done: ${added.length} new, ${changed.length} changed, ${removed.length} deleted.`)
