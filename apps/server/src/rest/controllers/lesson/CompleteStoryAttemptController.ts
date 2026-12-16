import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { CompleteStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
}

export class CompleteStoryAttemptController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const userId = await http.getAccountId()
    const useCase = new CompleteStoryAttemptUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    const completion = await useCase.execute({ userId, starId })
    return http.statusOk().send(completion)
  }
}
