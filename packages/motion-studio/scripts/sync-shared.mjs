// Copies the assets shared by every video (shared/) into each project's assets/shared/,
// so a project stays self-contained for the HyperFrames CLI and desktop app, which only
// serve files inside the project. The copies are ignored by Git; shared/ is the source.
//
// Usage: node scripts/sync-shared.mjs [projects/<name> ...]
// With no arguments it syncs every project. Extra arguments that aren't project
// directories (HyperFrames flags passed through package scripts) are ignored.

import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sharedDir = join(packageDir, 'shared')
const projectsDir = join(packageDir, 'projects')

function isProject(dir) {
  return existsSync(join(dir, 'index.html')) && existsSync(join(dir, 'hyperframes.json'))
}

function listProjects(args) {
  const requested = args
    .map((arg) => resolve(packageDir, arg))
    .filter((dir) => dirname(dir) === projectsDir && isProject(dir))
  if (requested.length > 0) return requested

  return readdirSync(projectsDir)
    .map((name) => join(projectsDir, name))
    .filter((dir) => statSync(dir).isDirectory() && isProject(dir))
}

if (!existsSync(sharedDir)) {
  console.error(`Shared assets folder not found: ${sharedDir}`)
  process.exit(1)
}

for (const projectDir of listProjects(process.argv.slice(2))) {
  const target = join(projectDir, 'assets', 'shared')
  // Replace the whole copy so files removed from shared/ disappear from projects too.
  rmSync(target, { recursive: true, force: true })
  cpSync(sharedDir, target, { recursive: true })
  console.log(`Synced shared assets into ${basename(projectDir)}/assets/shared`)
}
