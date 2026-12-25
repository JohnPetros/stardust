import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import type { StoredCopy } from '@/types'
import { PrivateRecords } from './PrivateFile'
import { storedCopySchema } from './schemas'

export class CopiesStorage {
  private readonly records: PrivateRecords<StoredCopy>

  constructor(homeDirectory: string) {
    this.records = new PrivateRecords(homeDirectory, 'copies', storedCopySchema)
  }

  async find(copyId: string): Promise<StoredCopy | null> {
    return await this.records.find(copyId)
  }

  async list(environment: TerminalEnvironment): Promise<StoredCopy[]> {
    return await this.records.list(environment)
  }

  async save(copy: StoredCopy): Promise<string> {
    return await this.records.save(copy)
  }

  async remove(copy: StoredCopy): Promise<void> {
    await this.records.remove(copy)
  }
}
