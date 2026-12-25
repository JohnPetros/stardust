import { mock, type Mock } from 'ts-jest-mocker'

import { BackofficeSessionsFaker } from '../../domain/entities/fakers/BackofficeSessionsFaker'
import { BackofficeSessionInvalidError } from '../../domain/errors'
import type { ApiKeySecretProvider, BackofficeSessionsRepository } from '../../interfaces'
import { AuthenticateBackofficeSessionUseCase } from '../AuthenticateBackofficeSessionUseCase'

const SESSION_ID = '11111111-1111-4111-8111-111111111111'
const ACCOUNT_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-01-10T12:00:00.000Z')

describe('Authenticate Backoffice Session Use Case', () => {
  let repository: Mock<BackofficeSessionsRepository>
  let secretProvider: Mock<ApiKeySecretProvider>
  let useCase: AuthenticateBackofficeSessionUseCase

  function fakeSession(expiresAt: string, revokedAt?: Date) {
    return BackofficeSessionsFaker.fake({
      id: SESSION_ID,
      accountId: ACCOUNT_ID,
      expiresAt: new Date(expiresAt),
      revokedAt,
    })
  }

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW)
    repository = mock<BackofficeSessionsRepository>()
    secretProvider = mock<ApiKeySecretProvider>()
    repository.findByHash.mockImplementation()
    secretProvider.hash.mockReturnValue('session-code-hash')
    useCase = new AuthenticateBackofficeSessionUseCase(repository, secretProvider)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should return the session and the account of an active code', async () => {
    repository.findByHash.mockResolvedValue(fakeSession('2026-01-10T12:00:00.001Z'))

    const response = await useCase.execute({ code: 'session-code' })

    expect(response).toEqual({ sessionId: SESSION_ID, accountId: ACCOUNT_ID })
    expect(secretProvider.hash).toHaveBeenCalledWith('session-code')
    expect(repository.findByHash.mock.calls[0][0].value).toBe('session-code-hash')
  })

  it('should refuse a code without session', async () => {
    repository.findByHash.mockResolvedValue(null)

    await expect(useCase.execute({ code: 'unknown' })).rejects.toThrow(
      BackofficeSessionInvalidError,
    )
  })

  it('should refuse an expired session', async () => {
    repository.findByHash.mockResolvedValue(fakeSession('2026-01-10T12:00:00.000Z'))

    await expect(useCase.execute({ code: 'session-code' })).rejects.toThrow(
      BackofficeSessionInvalidError,
    )
  })

  it('should refuse a revoked session', async () => {
    repository.findByHash.mockResolvedValue(
      fakeSession('2026-01-17T12:00:00.000Z', new Date('2026-01-09T12:00:00.000Z')),
    )

    await expect(useCase.execute({ code: 'session-code' })).rejects.toThrow(
      BackofficeSessionInvalidError,
    )
  })
})
