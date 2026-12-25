import { type Mock, mock } from 'ts-jest-mocker'

import type { Terminal } from '@stardust/core/global/interfaces'

import type { CopiesStorage } from '@/storage'
import type { StoredCopy } from '@/types'
import { ListCopiesCommand } from '../ListCopiesCommand'

describe('List Copies Command', () => {
  let terminal: Mock<Terminal>
  let copiesStorage: Mock<CopiesStorage>
  let command: ListCopiesCommand

  const fakeCopy = (status: StoredCopy['status']): StoredCopy => ({
    id: `copy-${status}`,
    environment: 'staging',
    starId: 'star-1',
    label: { name: 'Variáveis', slug: 'variaveis' },
    status,
    createdAt: '2030-01-01T00:00:00.000Z',
  })

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    copiesStorage = mock()
    command = new ListCopiesCommand(copiesStorage)

    terminal.getEnvironment.mockReturnValue('staging')
  })

  it('should list the copies of the environment with their state', async () => {
    const copies = [fakeCopy('saved'), fakeCopy('unconfirmed')]
    copiesStorage.list.mockResolvedValue(copies)

    await command.handle(terminal)

    expect(copiesStorage.list).toHaveBeenCalledWith('staging')
    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(value).toEqual({ environment: 'staging', copies })
    expect(text).toContain('copy-saved  salva  "Variáveis" | link "variaveis"')
    expect(text).toContain('copy-unconfirmed  não confirmada')
  })

  it('should say when there is no copy', async () => {
    copiesStorage.list.mockResolvedValue([])

    await command.handle(terminal)

    expect(terminal.printResult).toHaveBeenCalledWith(
      'Ambiente: staging\nNenhuma cópia neste ambiente.',
      { environment: 'staging', copies: [] },
    )
  })
})
