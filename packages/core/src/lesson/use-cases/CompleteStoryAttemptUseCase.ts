import { Id } from '#global/domain/structures/Id'
import type { UseCase } from '#global/interfaces/UseCase'
import type { StoryAttemptCompletionDto } from '../domain/entities/dtos'
import { StoryAttemptNotFoundError } from '../domain/errors/StoryAttemptNotFoundError'
import { StorySequence } from '../domain/structures/StorySequence'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../interfaces'

type Request = {
  userId: string
  starId: string
}

type Response = Promise<StoryAttemptCompletionDto>

export class CompleteStoryAttemptUseCase implements UseCase<Request, Response> {
  constructor(
    private readonly attemptsRepository: StoryAttemptsRepository,
    private readonly textBlocksRepository: TextBlocksRepository,
    private readonly questionsRepository: QuestionsRepository,
  ) {}

  async execute(request: Request): Response {
    const userId = Id.create(request.userId)
    const starId = Id.create(request.starId)
    const [textBlocks, questions, attempt] = await Promise.all([
      this.textBlocksRepository.findAllByStar(starId),
      this.questionsRepository.findAllByStar(starId),
      this.attemptsRepository.findByUserAndStar(userId, starId),
    ])

    if (!attempt) throw new StoryAttemptNotFoundError()

    const summary = attempt.complete(
      StorySequence.createFromContent(textBlocks, questions),
    )
    await this.attemptsRepository.remove(attempt)

    return {
      questionsCount: summary.questionsCount.value,
      incorrectAnswersCount: summary.incorrectAnswersCount.value,
    }
  }
}
