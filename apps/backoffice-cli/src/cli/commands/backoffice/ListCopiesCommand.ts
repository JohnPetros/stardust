import type { Command, Terminal } from '@stardust/core/global/interfaces'

import type { CopiesStorage } from '@/storage'
import { quoteContent, toVisibleText } from '@/terminal'
import type { StoredCopy } from '@/types'

function describeLine(copy: StoredCopy): string {
  const status = copy.status === 'saved' ? 'salva' : 'não confirmada'

  return `${copy.id}  ${status}  ${quoteContent(copy.label.name)} | link ${quoteContent(copy.label.slug)} | estrela ${toVisibleText(copy.starId)}  (${toVisibleText(copy.createdAt)})`
}

export class ListCopiesCommand implements Command {
  constructor(private readonly copiesStorage: CopiesStorage) {}

  async handle(terminal: Terminal): Promise<void> {
    const environment = terminal.getEnvironment()
    const copies = await this.copiesStorage.list(environment)
    const lines = copies.map(describeLine)
    if (lines.length === 0) lines.push('Nenhuma cópia neste ambiente.')

    terminal.printResult([`Ambiente: ${environment}`, ...lines].join('\n'), {
      environment,
      copies,
    })
  }
}
