import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { SaveStoryAttemptBlockDraftUseCase } from '@stardust/core/lesson/use-cases'

type Schema = {
  routeParams: {
    starId: string
    questionPosition: number
  }
  body: {
    assembly: BlockAssemblyDto
  }
}

export class SaveStoryAttemptBlockDraftController implements Controller<Schema> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async handle(http: Http<Schema>) {
    const { starId, questionPosition } = http.getRouteParams()
    const { assembly } = await http.getBody()
    const userId = await http.getAccountId()
    const useCase = new SaveStoryAttemptBlockDraftUseCase(
      this.attemptsRepository,
      this.textBlocksRepository,
      this.questionsRepository,
    )
    await useCase.execute({ userId, starId, questionPosition, assembly })
    return http.statusNoContent().send()
  }
}
