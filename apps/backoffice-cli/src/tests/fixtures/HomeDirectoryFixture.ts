import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The folder where the tool keeps sessions, plans and copies. */
export class HomeDirectoryFixture {
  path = ''

  async create(): Promise<void> {
    this.path = await mkdtemp(join(tmpdir(), 'stardust-integration-'))
  }

  async remove(): Promise<void> {
    await rm(this.path, { recursive: true, force: true })
  }

  async readSessions(): Promise<string> {
    return await readFile(this.sessionsPath(), 'utf8')
  }

  async writeSessions(content: string): Promise<void> {
    await writeFile(this.sessionsPath(), content)
  }

  /** The names of the staging plans saved so far. */
  async listPlans(): Promise<string[]> {
    const folder = join(this.path, '.local/share/stardust/staging/plans')

    return await readdir(folder).catch(() => [])
  }

  /** The content of every file, to search for what must not be saved. */
  async readEverything(): Promise<string> {
    const entries = await readdir(this.path, { recursive: true, withFileTypes: true })
    const files = entries.filter((entry) => entry.isFile())
    const contents = await Promise.all(
      files.map((file) => readFile(join(file.parentPath, file.name), 'utf8')),
    )

    return contents.join('\n')
  }

  private sessionsPath(): string {
    return join(this.path, '.config/stardust/sessions.json')
  }
}
