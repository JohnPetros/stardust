import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { AdvanceStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
  body: {
    position: number
  }
}

export class AdvanceStoryAttemptController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const { position } = await http.getBody()
    const userId = await http.getAccountId()
    const useCase = new AdvanceStoryAttemptUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    const attempt = await useCase.execute({ userId, starId, position })
    return http.statusOk().send(attempt)
  }
}
