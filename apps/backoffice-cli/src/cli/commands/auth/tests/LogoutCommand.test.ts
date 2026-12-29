import { type Mock, mock } from 'ts-jest-mocker'

import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CliError } from '@/errors'
import type { SessionsStorage } from '@/storage'
import { LogoutCommand } from '../LogoutCommand'

describe('Logout Command', () => {
  let terminal: Mock<Terminal>
  let service: Mock<BackofficeService>
  let sessionsStorage: Mock<SessionsStorage>
  let command: LogoutCommand

  const session = {
    code: 'marked-session-code',
    email: 'admin@stardust.dev',
    accountId: '6f1c2f2e-8d4e-4d5b-9d55-0c9a2b1d7e10',
    expiresAt: '2999-01-01T00:00:00.000Z',
  }

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    sessionsStorage = mock()
    command = new LogoutCommand(service, sessionsStorage)

    terminal.getEnvironment.mockReturnValue('production')
    sessionsStorage.find.mockResolvedValue(session)
    sessionsStorage.remove.mockResolvedValue()
    service.closeSession.mockResolvedValue(new RestResponse({ statusCode: 204 }))
  })

  it('should end the session on the Server and then remove the local one', async () => {
    await command.handle(terminal)

    expect(sessionsStorage.find).toHaveBeenCalledWith('production')
    expect(sessionsStorage.remove).toHaveBeenCalledWith('production')
    expect(service.closeSession.mock.invocationCallOrder[0]).toBeLessThan(
      sessionsStorage.remove.mock.invocationCallOrder[0] as number,
    )
    expect(terminal.printResult).toHaveBeenCalledWith(
      expect.stringContaining('production'),
      { environment: 'production', isLoggedOut: true },
    )
  })

  it('should remove a session that the Server no longer accepts', async () => {
    service.closeSession.mockResolvedValue(
      new RestResponse({ statusCode: 401, errorMessage: 'Sessão inválida' }),
    )

    await command.handle(terminal)

    expect(sessionsStorage.remove).toHaveBeenCalledWith('production')
  })

  it('should remove an expired session without calling the Server', async () => {
    sessionsStorage.find.mockResolvedValue({
      ...session,
      expiresAt: '2000-01-01T00:00:00.000Z',
    })

    await command.handle(terminal)

    expect(service.closeSession).not.toHaveBeenCalled()
    expect(sessionsStorage.remove).toHaveBeenCalledWith('production')
  })

  it('should require a saved session', async () => {
    sessionsStorage.find.mockResolvedValue(null)

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOGIN_REQUIRED',
      exitCode: 4,
    })
    expect(service.closeSession).not.toHaveBeenCalled()
  })

  it('should say that the local session was kept when the file fails', async () => {
    sessionsStorage.remove.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOCAL_FILE',
      message: 'sem permissão. A sessão local foi mantida.',
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it('should keep the local session when the Server does not answer', async () => {
    service.closeSession.mockRejectedValue(new CliError('UNREACHABLE', 'sem resposta'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'UNREACHABLE',
      message: 'sem resposta. A sessão local foi mantida.',
    })
    expect(sessionsStorage.remove).not.toHaveBeenCalled()
  })

  it('should keep the local session when the Server refuses', async () => {
    service.closeSession.mockResolvedValue(
      new RestResponse({ statusCode: 500, errorMessage: 'Erro interno' }),
    )

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: 'Erro interno. A sessão local foi mantida.',
    })
    expect(sessionsStorage.remove).not.toHaveBeenCalled()
  })
})
