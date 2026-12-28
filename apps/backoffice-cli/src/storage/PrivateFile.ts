import { randomUUID } from 'node:crypto'
import {
  chmod,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ZodType } from 'zod'

import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import { ENVIRONMENTS } from '@/constants'
import { CliError } from '@/errors'
import { isUuid } from './schemas'

const DIRECTORY_MODE = 0o700
const FILE_MODE = 0o600

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT'
}

function createUnreadableError(path: string): CliError {
  return new CliError(
    'LOCAL_FILE',
    `O arquivo ${path} não pôde ser lido. Ele não foi alterado.`,
  )
}

function parseContent(path: string, content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    throw createUnreadableError(path)
  }
}

/** A JSON file that only the computer user can read. */
export class PrivateFile {
  static async read<Value>(path: string, schema: ZodType<Value>): Promise<Value | null> {
    let content: string
    try {
      content = await readFile(path, 'utf8')
    } catch (error) {
      if (isMissingFile(error)) return null
      throw createUnreadableError(path)
    }

    const parsed = schema.safeParse(parseContent(path, content))
    if (!parsed.success) throw createUnreadableError(path)

    return parsed.data
  }

  static async write(path: string, value: unknown): Promise<void> {
    const directory = dirname(path)
    const temporaryPath = `${path}.${randomUUID()}.tmp`

    try {
      await mkdir(directory, { recursive: true, mode: DIRECTORY_MODE })
      const { mode } = await stat(directory)
      // Only narrows open folders: a folder the user made read-only stays read-only.
      if (mode & 0o077) await chmod(directory, DIRECTORY_MODE)
      await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, {
        mode: FILE_MODE,
        flag: 'wx',
      })
      await chmod(temporaryPath, FILE_MODE)
      await rename(temporaryPath, path)
    } catch {
      await rm(temporaryPath, { force: true }).catch(() => undefined)
      throw new CliError('LOCAL_FILE', `Não foi possível gravar o arquivo ${path}.`)
    }
  }

  static async remove(path: string): Promise<void> {
    try {
      await rm(path, { force: true })
    } catch {
      throw new CliError('LOCAL_FILE', `Não foi possível apagar o arquivo ${path}.`)
    }
  }

  static async list(directory: string): Promise<string[]> {
    try {
      return await readdir(directory)
    } catch (error) {
      if (isMissingFile(error)) return []
      throw new CliError('LOCAL_FILE', `Não foi possível ler a pasta ${directory}.`)
    }
  }
}

type PrivateRecord = {
  id: string
  environment: TerminalEnvironment
  createdAt: string
}

/** One private file per record, in a folder for each environment. */
export class PrivateRecords<Value extends PrivateRecord> {
  constructor(
    private readonly homeDirectory: string,
    private readonly folder: 'plans' | 'copies',
    private readonly schema: ZodType<Value>,
  ) {}

  /** Refuses a missing record, or one that belongs to another environment. */
  static require<Found extends PrivateRecord>(
    record: Found | null,
    environment: TerminalEnvironment,
    label: 'plano' | 'cópia',
  ): Found {
    if (!record) {
      throw new CliError(
        'REFUSED',
        `Não há ${label} com esse identificador neste computador. Nada foi alterado.`,
      )
    }

    if (record.environment !== environment) {
      throw new CliError(
        'REFUSED',
        `O identificador é de um registro (${label}) do ambiente ${record.environment}, e não de ${environment}. Use --env ${record.environment}. Nada foi alterado e nenhum pedido foi feito.`,
      )
    }

    return record
  }

  async find(id: string): Promise<Value | null> {
    if (!isUuid(id)) return null

    for (const environment of ENVIRONMENTS) {
      const record = await this.read(environment, id)
      if (record) return record
    }

    return null
  }

  async list(environment: TerminalEnvironment): Promise<Value[]> {
    const fileNames = await PrivateFile.list(this.getDirectory(environment))
    const ids = fileNames
      .filter((fileName) => fileName.endsWith('.json'))
      .map((fileName) => fileName.slice(0, -'.json'.length))
      .filter(isUuid)
    const records = await Promise.all(ids.map((id) => this.read(environment, id)))

    return records
      .filter((record): record is Awaited<Value> => record !== null)
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
  }

  async save(record: Value): Promise<string> {
    const path = this.getPath(record.environment, record.id)
    await PrivateFile.write(path, record)

    return path
  }

  async remove(record: Value): Promise<void> {
    await PrivateFile.remove(this.getPath(record.environment, record.id))
  }

  private getDirectory(environment: TerminalEnvironment): string {
    return join(this.homeDirectory, '.local/share/stardust', environment, this.folder)
  }

  private getPath(environment: TerminalEnvironment, id: string): string {
    if (!isUuid(id)) {
      throw new CliError('LOCAL_FILE', 'Identificador inválido para um arquivo local.')
    }

    return join(this.getDirectory(environment), `${id}.json`)
  }

  private async read(
    environment: TerminalEnvironment,
    id: string,
  ): Promise<Value | null> {
    const path = this.getPath(environment, id)
    const record = await PrivateFile.read(path, this.schema)
    if (record && (record.id !== id || record.environment !== environment)) {
      throw createUnreadableError(path)
    }

    return record
  }
}
