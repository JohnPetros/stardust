import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { RegisterStoryAttemptIncorrectAnswerUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
  }
  body: {
    questionPosition: number
  }
}

export class RegisterStoryAttemptIncorrectAnswerController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId } = http.getRouteParams()
    const { questionPosition } = await http.getBody()
    const userId = await http.getAccountId()
    const useCase = new RegisterStoryAttemptIncorrectAnswerUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    const attempt = await useCase.execute({ userId, starId, questionPosition })
    return http.statusOk().send(attempt)
  }
}
