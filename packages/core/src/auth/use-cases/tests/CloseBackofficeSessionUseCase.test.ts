import { mock, type Mock } from 'ts-jest-mocker'

import type { BackofficeSessionsRepository } from '../../interfaces'
import { CloseBackofficeSessionUseCase } from '../CloseBackofficeSessionUseCase'

const SESSION_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-01-10T12:00:00.000Z')

describe('Close Backoffice Session Use Case', () => {
  let repository: Mock<BackofficeSessionsRepository>
  let useCase: CloseBackofficeSessionUseCase

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW)
    repository = mock<BackofficeSessionsRepository>()
    repository.revoke.mockImplementation()
    useCase = new CloseBackofficeSessionUseCase(repository)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should revoke the session at the current moment', async () => {
    await useCase.execute({ sessionId: SESSION_ID })

    expect(repository.revoke).toHaveBeenCalledTimes(1)
    const [sessionId, revokedAt] = repository.revoke.mock.calls[0]
    expect(sessionId.value).toBe(SESSION_ID)
    expect(revokedAt).toEqual(NOW)
  })

  it('should not report success when the session cannot be revoked', async () => {
    repository.revoke.mockRejectedValue(new Error('database unavailable'))

    await expect(useCase.execute({ sessionId: SESSION_ID })).rejects.toThrow(
      'database unavailable',
    )
  })
})
