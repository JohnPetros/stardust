import { mock, type Mock } from 'ts-jest-mocker'
import type { CloseBackofficeSessionUseCase } from '@stardust/core/auth/use-cases'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CloseBackofficeSessionController } from '../CloseBackofficeSessionController'

describe('Close Backoffice Session Controller', () => {
  let http: Mock<Http<{ body: { sessionId: string } }>>
  let useCase: Mock<CloseBackofficeSessionUseCase>
  let controller: CloseBackofficeSessionController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new CloseBackofficeSessionController(useCase)
  })

  it('should close the authenticated session and answer 204 without a body', async () => {
    const response = new RestResponse()
    http.getBody.mockResolvedValue({ sessionId: 'session-id' })
    useCase.execute.mockResolvedValue()
    http.statusNoContent.mockReturnValue(http)
    http.send.mockReturnValue(response)

    const result = await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({ sessionId: 'session-id' })
    expect(http.statusNoContent).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith()
    expect(result).toBe(response)
  })
})
