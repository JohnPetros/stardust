import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import type { ListGalaxyTreeUseCase } from '@stardust/core/space/use-cases'

export class ListGalaxyTreeController implements Controller {
  constructor(private readonly useCase: ListGalaxyTreeUseCase) {}

  async handle(http: Http): Promise<RestResponse> {
    const galaxies = await this.useCase.execute()

    return http.statusOk().send(galaxies)
  }
}
