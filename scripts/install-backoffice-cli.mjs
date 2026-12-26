// Builds the `stardust` command line tool and installs it outside the repository.
// The installed package carries only the bundled build, so it works without the repository.
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const ROOT_DIRECTORY = fileURLToPath(new URL('..', import.meta.url))
const APP_DIRECTORY = 'apps/backoffice-cli'
const USAGE = 'Usage: pnpm run install:backoffice-cli [--pack-only <directory>]'

export function parseArguments(argumentsList) {
  const options = { help: false, packOnly: undefined }
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index]
    if (argument === '--') continue
    if (argument === '--help') {
      options.help = true
      continue
    }
    if (argument !== '--pack-only')
      throw new Error(`Unknown option: ${argument}\n${USAGE}`)
    const directory = argumentsList[index + 1]
    if (!directory || directory.startsWith('--')) {
      throw new Error(`--pack-only requires a directory\n${USAGE}`)
    }
    options.packOnly = directory
    index += 1
  }
  return options
}

function runCommand(command, argumentsList, { cwd }) {
  const { status, error } = spawnSync(command, argumentsList, { cwd, stdio: 'inherit' })
  if (error) throw error
  if (status !== 0) {
    throw new Error(
      `${command} ${argumentsList.join(' ')} failed with exit code ${status}`,
    )
  }
}

// Only what the installed command needs: no scripts and no workspace dependencies.
export function createPublishedManifest({ name, version, bin, engines }) {
  return { name, version, bin, engines, files: ['build'] }
}

export function getPackageFileName({ name, version }) {
  return `${name.replace('@', '').replace('/', '-')}-${version}.tgz`
}

export function installBackofficeCli({
  packOnly,
  rootDirectory = ROOT_DIRECTORY,
  temporaryDirectory = tmpdir(),
  run = runCommand,
}) {
  const appDirectory = join(rootDirectory, APP_DIRECTORY)
  const manifest = JSON.parse(readFileSync(join(appDirectory, 'package.json'), 'utf8'))
  run('pnpm', ['--filter', manifest.name, 'run', 'build'], { cwd: rootDirectory })

  const workingDirectory = mkdtempSync(join(temporaryDirectory, 'stardust-cli-'))
  try {
    const packageDirectory = join(workingDirectory, 'package')
    mkdirSync(packageDirectory)
    cpSync(join(appDirectory, 'build'), join(packageDirectory, 'build'), {
      recursive: true,
    })
    writeFileSync(
      join(packageDirectory, 'package.json'),
      `${JSON.stringify(createPublishedManifest(manifest), null, 2)}\n`,
    )
    const destination = packOnly ? resolve(packOnly) : workingDirectory
    mkdirSync(destination, { recursive: true })
    run('npm', ['pack', '--pack-destination', destination], { cwd: packageDirectory })
    const packagePath = join(destination, getPackageFileName(manifest))
    if (!packOnly) install(packagePath, run, workingDirectory)
    return packagePath
  } finally {
    rmSync(workingDirectory, { recursive: true, force: true })
  }
}

// Never uses sudo: a global npm folder without write access is reported to the user.
function install(packagePath, run, workingDirectory) {
  try {
    run('npm', ['install', '--global', packagePath], { cwd: workingDirectory })
  } catch (error) {
    throw new Error(
      `${error.message}\nCould not install the package. Check that your user can write to the npm global folder (npm config get prefix).`,
    )
  }
}

function main() {
  const options = parseArguments(process.argv.slice(2))
  if (options.help) {
    console.log(USAGE)
    return
  }
  const packagePath = installBackofficeCli(options)
  console.log(
    options.packOnly
      ? `Package created at ${packagePath}`
      : 'Installed. Run "stardust --help".',
  )
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    main()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
