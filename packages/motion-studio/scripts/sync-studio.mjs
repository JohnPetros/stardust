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
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const IGNORED_DIRS = new Set([
  '.hyperframes',
  '.thumbnails',
  '.waveform-cache',
  'renders',
  'node_modules',
  'snapshots',
])
export const SHARED_DIR = join('assets', 'shared')

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultProjectsDir = join(packageDir, 'projects')

function isDirectory(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

// Throws when no Studio home is found or when several Windows users have one.
export function findStudioHome({
  env = process.env,
  home = homedir(),
  windowsUsers = '/mnt/c/Users',
} = {}) {
  if (env.HYPERFRAMES_STUDIO_DIR) return env.HYPERFRAMES_STUDIO_DIR

  const local = join(home, '.hyperframes-studio')
  if (existsSync(local)) return local

  // Under WSL the app runs on Windows, so its Studio home is in a Windows user folder.
  if (existsSync(windowsUsers)) {
    const homes = readdirSync(windowsUsers)
      .map((user) => join(windowsUsers, user, '.hyperframes-studio'))
      .filter(isDirectory)
    if (homes.length === 1) return homes[0]
    if (homes.length > 1) {
      throw new Error(
        `Several Studio homes found; set HYPERFRAMES_STUDIO_DIR to one of:\n  ${homes.join('\n  ')}`,
      )
    }
  }

  throw new Error('HyperFrames Studio home not found; set HYPERFRAMES_STUDIO_DIR.')
}

// Maps each file's path relative to root to its absolute path, skipping caches and artifacts.
export function listFiles(root, { skipShared }) {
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

// Compares sizes first, so only files of equal size are read and hashed.
export function sameContent(a, b) {
  if (statSync(a).size !== statSync(b).size) return false
  return hash(a) === hash(b)
}

// Lists what a push or pull would add, change and delete in the target.
export function planSync({
  direction,
  project,
  projectsDir = defaultProjectsDir,
  studioHome,
}) {
  if (!['push', 'pull'].includes(direction))
    throw new Error(`Unknown direction: ${direction}`)

  const name = basename(project.replace(/[\\/]+$/, ''))
  const repoProject = join(projectsDir, name)
  const studioProject = join(studioHome, name)

  if (!existsSync(join(repoProject, 'index.html')))
    throw new Error(`Not a project in the repository: ${repoProject}`)
  if (direction === 'pull' && !existsSync(join(studioProject, 'index.html'))) {
    throw new Error(`The desktop app has no project named ${name} in ${studioHome}`)
  }

  const [source, target] =
    direction === 'push' ? [repoProject, studioProject] : [studioProject, repoProject]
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
    else if (!sameContent(path, targetFiles.get(rel))) changed.push(rel)
  }
  for (const rel of targetFiles.keys()) if (!sourceFiles.has(rel)) removed.push(rel)

  // Files the app changed in its copy of assets/shared/, which a pull leaves behind.
  const sharedEdits = []
  if (direction === 'pull') {
    const repoShared = listFiles(join(repoProject, SHARED_DIR), { skipShared: false })
    for (const [rel, path] of listFiles(studioProject, { skipShared: false })) {
      if (!rel.startsWith(SHARED_DIR + sep)) continue
      const repoPath = repoShared.get(relative(SHARED_DIR, rel))
      if (!repoPath || !sameContent(repoPath, path)) sharedEdits.push(rel)
    }
  }

  return {
    name,
    direction,
    source,
    target,
    sourceFiles,
    added: added.sort(),
    changed: changed.sort(),
    removed: removed.sort(),
    sharedEdits: sharedEdits.sort(),
  }
}

// Copies new and changed files to the target and deletes the ones missing from the source.
export function applySync({ sourceFiles, target, added, changed, removed }) {
  for (const rel of [...added, ...changed]) {
    const to = join(target, rel)
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(sourceFiles.get(rel), to)
  }
  for (const rel of removed) rmSync(join(target, rel))
}

function main(argv) {
  const [direction, project, ...flags] = argv
  if (!['push', 'pull'].includes(direction) || !project) {
    throw new Error('Usage: node scripts/sync-studio.mjs <push|pull> <project> [--apply]')
  }

  const plan = planSync({ direction, project, studioHome: findStudioHome() })
  const label =
    direction === 'push' ? 'repository -> desktop app' : 'desktop app -> repository'
  console.log(`${plan.name}: ${label}`)
  console.log(`  from ${plan.source}`)
  console.log(`  to   ${plan.target}`)

  if (plan.sharedEdits.length > 0) {
    console.log(
      `\n  Not pulled: the app's copy differs in ${SHARED_DIR}${sep}. Edit those files in shared/ instead:`,
    )
    for (const rel of plan.sharedEdits) console.log(`    ${rel}`)
  }

  const { added, changed, removed } = plan
  if (added.length + changed.length + removed.length === 0) {
    console.log('\n  Already in sync.')
    return
  }

  for (const [title, list] of [
    ['New', added],
    ['Changed', changed],
    ['Deleted from the target', removed],
  ]) {
    if (list.length === 0) continue
    console.log(`\n  ${title}:`)
    for (const rel of list) console.log(`    ${rel}`)
  }

  if (!flags.includes('--apply')) {
    console.log(`\n  Dry run: nothing written. Run again with --apply to ${direction}.`)
    return
  }

  applySync(plan)
  console.log(
    `\n  Done: ${added.length} new, ${changed.length} changed, ${removed.length} deleted.`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
