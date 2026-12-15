import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { GetStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
}

export class FetchStoryAttemptController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const userId = await http.getAccountId()
    const useCase = new GetStoryAttemptUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    const attempt = await useCase.execute({ userId, starId })
    return http.statusOk().send(attempt)
  }
}
