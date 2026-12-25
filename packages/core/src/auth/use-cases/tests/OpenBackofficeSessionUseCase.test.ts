import { mock, type Mock } from 'ts-jest-mocker'

import type { ApiKeySecretProvider, BackofficeSessionsRepository } from '../../interfaces'
import { OpenBackofficeSessionUseCase } from '../OpenBackofficeSessionUseCase'

const ACCOUNT_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-01-10T12:00:00.000Z')

describe('Open Backoffice Session Use Case', () => {
  let repository: Mock<BackofficeSessionsRepository>
  let secretProvider: Mock<ApiKeySecretProvider>
  let useCase: OpenBackofficeSessionUseCase

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW)
    repository = mock<BackofficeSessionsRepository>()
    secretProvider = mock<ApiKeySecretProvider>()
    repository.add.mockImplementation()
    secretProvider.generateToken.mockReturnValue('session-code')
    secretProvider.hash.mockReturnValue('session-code-hash')
    useCase = new OpenBackofficeSessionUseCase(repository, secretProvider)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should return a new code with a seven days expiration', async () => {
    const response = await useCase.execute({ accountId: ACCOUNT_ID })

    expect(response).toStrictEqual({
      code: 'session-code',
      accountId: ACCOUNT_ID,
      expiresAt: '2026-01-17T12:00:00.000Z',
    })
    expect(secretProvider.generateToken).toHaveBeenCalledWith(32)
  })

  it('should store only the hash of the code', async () => {
    await useCase.execute({ accountId: ACCOUNT_ID })

    expect(secretProvider.hash).toHaveBeenCalledWith('session-code')
    expect(repository.add).toHaveBeenCalledTimes(1)
    const session = repository.add.mock.calls[0][0]
    expect(session.codeHash.value).toBe('session-code-hash')
    expect(session.accountId.value).toBe(ACCOUNT_ID)
    expect(session.createdAt).toEqual(NOW)
    expect(Object.values(session.dto)).not.toContain('session-code')
  })
})
