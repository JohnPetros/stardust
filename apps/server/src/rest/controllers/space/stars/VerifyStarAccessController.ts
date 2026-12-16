import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  GalaxiesRepository,
  PlanetsRepository,
  StarsRepository,
} from '@stardust/core/space/interfaces'
import { GetStarCompletionUseCase } from '@stardust/core/space/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
  body: {
    completedStarsIds: string[]
    openedPlanetsIds: string[]
  }
}

export class VerifyStarAccessController implements Controller<Schema> {
  constructor(
    private readonly starsRepository: StarsRepository,
    private readonly planetsRepository: PlanetsRepository,
    private readonly galaxiesRepository: GalaxiesRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const { completedStarsIds, openedPlanetsIds } = await http.getBody()
    const useCase = new GetStarCompletionUseCase(
      this.starsRepository,
      this.planetsRepository,
      this.galaxiesRepository,
    )
    await useCase.execute({ starId, completedStarsIds, openedPlanetsIds })
    return http.pass()
  }
}
