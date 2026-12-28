import { join } from 'node:path'

import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import type { StoredSession } from '@/types'
import { PrivateFile } from './PrivateFile'
import { storedSessionsSchema } from './schemas'

export class SessionsStorage {
  private readonly path: string

  constructor(homeDirectory: string) {
    this.path = join(homeDirectory, '.config/stardust/sessions.json')
  }

  static isExpired(session: StoredSession, moment = new Date()): boolean {
    return new Date(session.expiresAt).getTime() <= moment.getTime()
  }

  async find(environment: TerminalEnvironment): Promise<StoredSession | null> {
    const sessions = await this.readAll()

    return sessions[environment] ?? null
  }

  async save(environment: TerminalEnvironment, session: StoredSession): Promise<void> {
    const sessions = await this.readAll()

    await PrivateFile.write(this.path, { ...sessions, [environment]: session })
  }

  async remove(environment: TerminalEnvironment): Promise<void> {
    const { [environment]: removed, ...others } = await this.readAll()

    if (removed) await PrivateFile.write(this.path, others)
  }

  private async readAll() {
    return (await PrivateFile.read(this.path, storedSessionsSchema)) ?? {}
  }
}
