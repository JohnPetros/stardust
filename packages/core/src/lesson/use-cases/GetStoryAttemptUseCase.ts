import { Id } from '#global/domain/structures/Id'
import type { UseCase } from '#global/interfaces/UseCase'
import { StoryAttempt } from '../domain/entities/StoryAttempt'
import type { StoryAttemptDto } from '../domain/entities/dtos'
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

type Response = Promise<StoryAttemptDto>

export class GetStoryAttemptUseCase implements UseCase<Request, Response> {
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
    const sequence = StorySequence.createFromContent(textBlocks, questions)

    if (attempt?.isBeyond(sequence).isFalse) return attempt.dto
    if (attempt) await this.attemptsRepository.remove(attempt)

    return await this.createAttempt(userId, starId)
  }

  private async createAttempt(userId: Id, starId: Id): Response {
    await this.attemptsRepository.add(StoryAttempt.createNew(userId, starId))
    // Read back: a concurrent request may have created the attempt first.
    const attempt = await this.attemptsRepository.findByUserAndStar(userId, starId)

    if (!attempt) throw new StoryAttemptNotFoundError()

    return attempt.dto
  }
}
