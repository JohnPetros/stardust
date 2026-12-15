import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { StoryAttemptAnswerValue } from '@stardust/core/lesson/entities/dtos'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { RegisterStoryAttemptApprovedAnswerUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
  body: {
    questionPosition: number
    answer: StoryAttemptAnswerValue
  }
}

export class RegisterStoryAttemptApprovedAnswerController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const { questionPosition, answer } = await http.getBody()
    const userId = await http.getAccountId()
    const useCase = new RegisterStoryAttemptApprovedAnswerUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    const attempt = await useCase.execute({ userId, starId, questionPosition, answer })
    return http.statusOk().send(attempt)
  }
}
