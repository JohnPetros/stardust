import { type Mock, mock } from 'ts-jest-mocker'

import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CliError } from '@/errors'
import type { SessionsStorage } from '@/storage'
import { LoginCommand } from '../LoginCommand'

describe('Login Command', () => {
  let terminal: Mock<Terminal>
  let service: Mock<BackofficeService>
  let sessionsStorage: Mock<SessionsStorage>
  let command: LoginCommand

  const email = 'admin@stardust.dev'
  const password = 'marked-password'
  const opened = {
    code: 'marked-session-code',
    accountId: '6f1c2f2e-8d4e-4d5b-9d55-0c9a2b1d7e10',
    expiresAt: '2030-01-08T00:00:00.000Z',
  }
  const previous = {
    code: 'previous-code',
    email,
    accountId: opened.accountId,
    expiresAt: '2030-01-01T00:00:00.000Z',
  }

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    sessionsStorage = mock()
    command = new LoginCommand(service, sessionsStorage)

    terminal.getEnvironment.mockReturnValue('staging')
    terminal.ask.mockResolvedValue(` ${email} `)
    terminal.askSecret.mockResolvedValue(password)
    sessionsStorage.find.mockResolvedValue(null)
    sessionsStorage.save.mockResolvedValue()
    service.openSession.mockResolvedValue(
      new RestResponse({ statusCode: 201, body: opened }),
    )
    service.closeSession.mockResolvedValue(new RestResponse({ statusCode: 204 }))
  })

  it('should save the session of the environment without showing secrets', async () => {
    await command.handle(terminal)

    expect(service.openSession).toHaveBeenCalledWith(
      expect.objectContaining({ value: email }),
      expect.objectContaining({ value: password }),
    )
    expect(sessionsStorage.save).toHaveBeenCalledWith('staging', { ...opened, email })
    expect(service.closeSession).not.toHaveBeenCalled()
    expect(terminal.printResult).toHaveBeenCalledTimes(1)

    const output = JSON.stringify(terminal.printResult.mock.calls)
    expect(output).toContain('staging')
    expect(output).not.toContain(password)
    expect(output).not.toContain(opened.code)
  })

  it('should end the previous session after saving the new one', async () => {
    sessionsStorage.find.mockResolvedValue(previous)

    await command.handle(terminal)

    expect(service.closeSession).toHaveBeenCalledTimes(1)
    expect(sessionsStorage.save.mock.invocationCallOrder[0]).toBeLessThan(
      service.closeSession.mock.invocationCallOrder[0] as number,
    )
    expect(terminal.printNotice).not.toHaveBeenCalled()
  })

  it('should not warn when the previous session was already over', async () => {
    sessionsStorage.find.mockResolvedValue(previous)
    service.closeSession.mockResolvedValue(
      new RestResponse({ statusCode: 401, errorMessage: 'Sessão inválida' }),
    )

    await command.handle(terminal)

    expect(terminal.printNotice).not.toHaveBeenCalled()
  })

  it.each([
    ['refuses', async () => new RestResponse({ statusCode: 500, errorMessage: 'erro' })],
    [
      'does not answer',
      async () => {
        throw new CliError('UNREACHABLE', 'sem resposta')
      },
    ],
  ])('should warn when the Server %s to end the previous session', async (_, answer) => {
    sessionsStorage.find.mockResolvedValue(previous)
    service.closeSession.mockImplementation(answer)

    await command.handle(terminal)

    expect(terminal.printNotice).toHaveBeenCalledWith(
      expect.stringContaining('sessão anterior'),
    )
    expect(terminal.printResult).toHaveBeenCalledTimes(1)
  })

  it.each([
    [401, 'E-mail ou senha incorretos'],
    [403, 'Esta conta não tem acesso ao Backoffice'],
  ])(
    'should save no session when the Server answers %i',
    async (statusCode, errorMessage) => {
      service.openSession.mockResolvedValue(
        new RestResponse({ statusCode, errorMessage }),
      )

      await expect(command.handle(terminal)).rejects.toMatchObject({
        code: 'REFUSED',
        exitCode: 1,
        message: `${errorMessage}. Nenhuma sessão foi criada.`,
      })
      expect(sessionsStorage.save).not.toHaveBeenCalled()
      expect(service.closeSession).not.toHaveBeenCalled()
    },
  )

  it('should say that nothing was saved when the Server does not answer', async () => {
    service.openSession.mockRejectedValue(new CliError('UNREACHABLE', 'sem resposta'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'UNREACHABLE',
      message: 'sem resposta. Nenhuma sessão foi salva.',
    })
    expect(sessionsStorage.save).not.toHaveBeenCalled()
  })

  it.each([
    ['not-an-email', password],
    [email, '123'],
  ])('should refuse an invalid credential without any request', async (typed, secret) => {
    terminal.ask.mockResolvedValue(typed)
    terminal.askSecret.mockResolvedValue(secret)

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(service.openSession).not.toHaveBeenCalled()
  })

  it('should say that the session was not saved when the file fails', async () => {
    sessionsStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOCAL_FILE',
      message: 'sem permissão. A sessão não foi salva neste computador.',
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it('should change nothing when the user cancels', async () => {
    terminal.askSecret.mockRejectedValue(new CliError('CANCELLED', 'cancelado'))

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'CANCELLED' })
    expect(service.openSession).not.toHaveBeenCalled()
    expect(sessionsStorage.save).not.toHaveBeenCalled()
  })
})
