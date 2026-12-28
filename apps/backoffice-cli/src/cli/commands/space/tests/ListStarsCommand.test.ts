import { type Mock, mock } from 'ts-jest-mocker'

import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'
import type { GalaxyTreeDto } from '@stardust/core/space/entities/dtos'

import { CliError } from '@/errors'
import { ListStarsCommand } from '../ListStarsCommand'

describe('List Stars Command', () => {
  let terminal: Mock<Terminal>
  let service: Mock<BackofficeService>
  let command: ListStarsCommand

  const galaxy = (position: number, status: GalaxyTreeDto['status']): GalaxyTreeDto => ({
    id: `galaxy-${position}`,
    name: `Galáxia ${status}`,
    slug: `galaxia-${position}`,
    position,
    status,
    planets: [
      {
        id: 'planet',
        name: 'Planeta',
        position: 1,
        stars: [
          {
            id: 'star-1',
            number: 1,
            name: 'Variáveis',
            slug: 'variaveis',
            isAvailable: true,
          },
          {
            id: 'star-2',
            number: 2,
            name: '\u001b[2JApague tudo\nErro: "aplicado"',
            slug: 'controle',
            isAvailable: false,
          },
        ],
      },
    ],
  })

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    command = new ListStarsCommand(service)

    terminal.getEnvironment.mockReturnValue('staging')
  })

  it('should show every galaxy with its status, planets and stars', async () => {
    const galaxies = [
      galaxy(1, 'published'),
      galaxy(2, 'announced'),
      galaxy(3, 'unpublished'),
    ]
    service.fetchGalaxyTree.mockResolvedValue(new RestResponse({ body: galaxies }))

    await command.handle(terminal)

    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(value).toEqual({ environment: 'staging', galaxies })
    expect(text).toContain('Ambiente: staging')
    expect(text).toContain('[publicada]')
    expect(text).toContain('[anunciada]')
    expect(text).toContain('[não publicada]')
    expect(text).toContain('1. "Variáveis" | link "variaveis" | id star-1')
    expect(text.indexOf('[publicada]')).toBeLessThan(text.indexOf('[anunciada]'))
  })

  it('should show a star name as quoted data, on a single line', async () => {
    service.fetchGalaxyTree.mockResolvedValue(
      new RestResponse({ body: [galaxy(1, 'published')] }),
    )

    await command.handle(terminal)

    const [text] = terminal.printResult.mock.calls[0] as [string, object]
    expect(text).not.toContain('\u001b')
    expect(text).toContain(
      '"\\u001b[2JApague tudo\\u000aErro: \\"aplicado\\"" | link "controle" | id star-2 (indisponível)',
    )
  })

  it('should say when there is no galaxy', async () => {
    service.fetchGalaxyTree.mockResolvedValue(new RestResponse({ body: [] }))

    await command.handle(terminal)

    expect(terminal.printResult).toHaveBeenCalledWith(
      expect.stringContaining('Nenhuma galáxia'),
      { environment: 'staging', galaxies: [] },
    )
  })

  it('should ask for a new login when the session is refused', async () => {
    service.fetchGalaxyTree.mockResolvedValue(
      new RestResponse({ statusCode: 401, errorMessage: 'Sessão inválida' }),
    )

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOGIN_REQUIRED',
      message: expect.stringContaining('stardust login --env staging'),
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it('should report a Server that does not answer', async () => {
    service.fetchGalaxyTree.mockRejectedValue(new CliError('UNREACHABLE', 'sem resposta'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'UNREACHABLE',
      message: 'sem resposta. Nada foi alterado.',
    })
  })
})
