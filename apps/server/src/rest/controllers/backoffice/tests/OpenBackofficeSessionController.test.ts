import { mock, type Mock } from 'ts-jest-mocker'
import type { OpenBackofficeSessionUseCase } from '@stardust/core/auth/use-cases'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { OpenBackofficeSessionController } from '../OpenBackofficeSessionController'

describe('Open Backoffice Session Controller', () => {
  let http: Mock<Http>
  let useCase: Mock<OpenBackofficeSessionUseCase>
  let controller: OpenBackofficeSessionController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new OpenBackofficeSessionController(useCase)
  })

  it('should open a session for the authenticated account and answer 201', async () => {
    const session = {
      code: 'session-code',
      accountId: 'account-id',
      expiresAt: '2027-01-01T00:00:00.000Z',
    }
    const response = new RestResponse({ body: session })
    http.getAccountId.mockResolvedValue(session.accountId)
    useCase.execute.mockResolvedValue(session)
    http.statusCreated.mockReturnValue(http)
    http.send.mockReturnValue(response)

    const result = await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({ accountId: 'account-id' })
    expect(http.getBody).not.toHaveBeenCalled()
    expect(http.statusCreated).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith(session)
    expect(result).toBe(response)
  })
})
