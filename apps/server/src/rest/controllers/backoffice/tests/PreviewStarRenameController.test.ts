import { mock, type Mock } from 'ts-jest-mocker'
import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import type { PreviewStarRenameUseCase } from '@stardust/core/backoffice/use-cases'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { ENV } from '@/constants'
import { PreviewStarRenameController } from '../PreviewStarRenameController'

type Schema = {
  body: { starId: string; name?: string; restoredPlanId?: string }
}

const operation: StarRenameOperationDto = {
  type: 'star-rename',
  starId: 'star-id',
  current: { name: 'Old name', slug: 'old-name' },
  next: { name: 'New name', slug: 'new-name' },
}

describe('Preview Star Rename Controller', () => {
  const environment = ENV.environment
  let http: Mock<Http<Schema>>
  let useCase: Mock<PreviewStarRenameUseCase>
  let controller: PreviewStarRenameController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new PreviewStarRenameController(useCase)
    useCase.execute.mockResolvedValue(operation)
    http.statusOk.mockReturnValue(http)
    http.send.mockReturnValue(new RestResponse())
  })

  afterEach(() => {
    ENV.environment = environment
  })

  it('should preview a new name, leaving the rest of the body out', async () => {
    ENV.environment = 'production'
    const body = { starId: 'star-id', name: 'New name', sessionId: 'session-id' }
    http.getBody.mockResolvedValue(body)

    await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({
      starId: 'star-id',
      name: 'New name',
    })
    expect(http.statusOk).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith({ operation, isPasswordRequired: true })
  })

  it('should preview a restore and not ask for the password under staging rules', async () => {
    ENV.environment = 'staging'
    http.getBody.mockResolvedValue({ starId: 'star-id', restoredPlanId: 'plan-id' })

    await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({
      starId: 'star-id',
      restoredPlanId: 'plan-id',
    })
    expect(http.send).toHaveBeenCalledWith({ operation, isPasswordRequired: false })
  })
})
