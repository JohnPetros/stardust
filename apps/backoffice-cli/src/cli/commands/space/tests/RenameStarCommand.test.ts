import { type Mock, mock } from 'ts-jest-mocker'

import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CliError } from '@/errors'
import type { PlansStorage } from '@/storage'
import { RenameStarCommand } from '../RenameStarCommand'

type Input = { starId: string; name: string }

describe('Rename Star Command', () => {
  let terminal: Mock<Terminal<Input>>
  let service: Mock<BackofficeService>
  let plansStorage: Mock<PlansStorage>
  let command: RenameStarCommand

  const starId = '0b0c5c0e-9a55-4f3e-8a8e-3a1f3a2a9d01'
  const preview = {
    operation: {
      type: 'star-rename' as const,
      starId,
      current: { name: 'Variáveis', slug: 'variaveis' },
      next: { name: 'Guardando valores', slug: 'guardando-valores' },
    },
    isPasswordRequired: true,
  }

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    plansStorage = mock()
    command = new RenameStarCommand(service, plansStorage)

    terminal.getEnvironment.mockReturnValue('production')
    terminal.getInput.mockReturnValue({ starId, name: '  Guardando valores  ' })
    plansStorage.save.mockResolvedValue('/home/admin/plan.json')
    service.previewStarRename.mockResolvedValue(new RestResponse({ body: preview }))
  })

  it('should save a pending plan with the current and next label', async () => {
    await command.handle(terminal)

    expect(service.previewStarRename).toHaveBeenCalledWith(
      expect.objectContaining({ value: starId }),
      expect.objectContaining({ value: 'Guardando valores' }),
    )
    expect(plansStorage.save).toHaveBeenCalledWith({
      id: expect.any(String),
      environment: 'production',
      operation: preview.operation,
      isPasswordRequired: true,
      status: 'pending',
      createdAt: expect.any(String),
    })
    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(text).toContain('Nome: "Variáveis" → "Guardando valores"')
    expect(text).toContain('Link: "variaveis" → "guardando-valores"')
    expect(text).toContain('--env production')
    expect(value).toMatchObject({
      environment: 'production',
      planPath: '/home/admin/plan.json',
    })
  })

  it.each([
    [{ starId: '', name: 'Guardando valores' }],
    [{ starId: '../../sessions', name: 'Guardando valores' }],
    [{ starId, name: ' a ' }],
  ])('should refuse the invalid input %j without any request', async (input) => {
    terminal.getInput.mockReturnValue(input)

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: expect.stringContaining('Nenhum plano foi criado'),
    })
    expect(service.previewStarRename).not.toHaveBeenCalled()
    expect(plansStorage.save).not.toHaveBeenCalled()
  })

  it.each([
    [400, 'Nome deve conter no máximo 100 caracteres'],
    [404, 'Estrela não encontrada'],
    [409, 'O link desse nome já é usado por outra estrela'],
  ])(
    'should create no plan when the Server answers %i',
    async (statusCode, errorMessage) => {
      service.previewStarRename.mockResolvedValue(
        new RestResponse({ statusCode, errorMessage }),
      )

      await expect(command.handle(terminal)).rejects.toMatchObject({
        code: 'REFUSED',
        message: `${errorMessage}. Nenhum plano foi criado e nada foi alterado.`,
      })
      expect(plansStorage.save).not.toHaveBeenCalled()
    },
  )

  it('should create no plan when the Server does not answer', async () => {
    service.previewStarRename.mockRejectedValue(
      new CliError('UNREACHABLE', 'sem resposta'),
    )

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'UNREACHABLE',
    })
    expect(plansStorage.save).not.toHaveBeenCalled()
  })

  it('should report a plan that cannot be saved', async () => {
    plansStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOCAL_FILE',
      message: 'sem permissão. Nenhum plano foi criado e nada foi alterado.',
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })
})
