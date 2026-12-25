import { mock, type Mock } from 'ts-jest-mocker'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'
import type { GalaxyTreeDto } from '@stardust/core/space/entities/dtos'
import type { ListGalaxyTreeUseCase } from '@stardust/core/space/use-cases'

import { ListGalaxyTreeController } from '../ListGalaxyTreeController'

describe('List Galaxy Tree Controller', () => {
  let http: Mock<Http>
  let useCase: Mock<ListGalaxyTreeUseCase>
  let controller: ListGalaxyTreeController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new ListGalaxyTreeController(useCase)
  })

  it('should answer 200 with the galaxy tree', async () => {
    const galaxies: GalaxyTreeDto[] = [
      {
        id: 'galaxy-id',
        name: 'Galaxy',
        slug: 'galaxy',
        position: 1,
        status: 'published',
        planets: [],
      },
    ]
    const response = new RestResponse({ body: galaxies })
    useCase.execute.mockResolvedValue(galaxies)
    http.statusOk.mockReturnValue(http)
    http.send.mockReturnValue(response)

    const result = await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith()
    expect(http.statusOk).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith(galaxies)
    expect(result).toBe(response)
  })
})
