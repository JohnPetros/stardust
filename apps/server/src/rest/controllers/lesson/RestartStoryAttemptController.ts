import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { StoryAttemptsRepository } from '@stardust/core/lesson/interfaces'
import { RestartStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
}

export class RestartStoryAttemptController implements Controller<Schema> {
  constructor(private readonly attemptsRepository: StoryAttemptsRepository) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const userId = await http.getAccountId()
    const useCase = new RestartStoryAttemptUseCase(this.attemptsRepository)
    await useCase.execute({ userId, starId })
    return http.statusNoContent().send()
  }
}
