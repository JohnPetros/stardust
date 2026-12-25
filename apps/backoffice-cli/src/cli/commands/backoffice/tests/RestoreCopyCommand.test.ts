import { type Mock, mock } from 'ts-jest-mocker'

import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CliError } from '@/errors'
import type { CopiesStorage, PlansStorage } from '@/storage'
import type { StoredCopy } from '@/types'
import { RestoreCopyCommand } from '../RestoreCopyCommand'

type Input = { copyId: string }

describe('Restore Copy Command', () => {
  let terminal: Mock<Terminal<Input>>
  let service: Mock<BackofficeService>
  let plansStorage: Mock<PlansStorage>
  let copiesStorage: Mock<CopiesStorage>
  let command: RestoreCopyCommand

  const copy: StoredCopy = {
    id: '1f1d1b1a-2222-4f3e-8a8e-3a1f3a2a9d01',
    environment: 'staging',
    starId: '0b0c5c0e-9a55-4f3e-8a8e-3a1f3a2a9d01',
    label: { name: 'Variáveis', slug: 'variaveis-trilha-anterior' },
    status: 'saved',
    createdAt: '2030-01-01T00:00:00.000Z',
  }
  const preview = {
    operation: {
      type: 'star-rename' as const,
      starId: copy.starId,
      current: { name: 'Guardando valores', slug: 'guardando-valores' },
      next: copy.label,
      restoredPlanId: copy.id,
    },
    isPasswordRequired: false,
  }

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    plansStorage = mock()
    copiesStorage = mock()
    command = new RestoreCopyCommand(service, plansStorage, copiesStorage)

    terminal.getEnvironment.mockReturnValue('staging')
    terminal.getInput.mockReturnValue({ copyId: copy.id })
    copiesStorage.find.mockResolvedValue(copy)
    plansStorage.save.mockResolvedValue('/home/admin/plan.json')
    service.previewStarRestore.mockResolvedValue(new RestResponse({ body: preview }))
  })

  it('should prepare a new plan that returns the exact name and link', async () => {
    await command.handle(terminal)

    expect(service.previewStarRestore).toHaveBeenCalledWith(
      expect.objectContaining({ value: copy.starId }),
      expect.objectContaining({ value: copy.id }),
    )
    const [plan] = plansStorage.save.mock.calls[0] as [{ id: string }]
    expect(plan).toMatchObject({ operation: preview.operation, status: 'pending' })
    expect(plan.id).not.toBe(copy.id)
    const [text] = terminal.printResult.mock.calls[0] as [string, object]
    expect(text).toContain('Link: "guardando-valores" → "variaveis-trilha-anterior"')
    expect(text).toContain(`stardust plans apply ${plan.id} --env staging`)
  })

  it.each([
    [404, 'Não há registro de um plano aplicado para essa estrela'],
    [409, 'A estrela já tem esse nome, então nada mudaria'],
  ])(
    'should create no plan when the Server answers %i',
    async (statusCode, errorMessage) => {
      service.previewStarRestore.mockResolvedValue(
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
    service.previewStarRestore.mockRejectedValue(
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
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it.each([[{ ...copy, environment: 'production' as const }], [null]])(
    'should not call the Server for the copy %j',
    async (found) => {
      copiesStorage.find.mockResolvedValue(found)

      await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
      expect(service.previewStarRestore).not.toHaveBeenCalled()
    },
  )

  it('should refuse an ID that is not a UUID', async () => {
    terminal.getInput.mockReturnValue({ copyId: 'copy' })

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(copiesStorage.find).not.toHaveBeenCalled()
  })
})
