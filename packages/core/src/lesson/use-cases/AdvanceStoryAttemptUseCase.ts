import { Id } from '#global/domain/structures/Id'
import { Integer } from '#global/domain/structures/Integer'
import type { UseCase } from '#global/interfaces/UseCase'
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
  position: number
}

type Response = Promise<StoryAttemptDto>

export class AdvanceStoryAttemptUseCase implements UseCase<Request, Response> {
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

    const sequence = StorySequence.createFromContent(textBlocks, questions)
    const previousPosition = attempt.continuationPosition
    attempt.advance(Integer.create(request.position, 'Posição'), sequence)

    if (attempt.continuationPosition.isEqualTo(previousPosition).isTrue) {
      return attempt.dto
    }

    await this.attemptsRepository.replace(attempt)
    // Read back: the repository owns the version of the saved attempt.
    const savedAttempt = await this.attemptsRepository.findByUserAndStar(userId, starId)

    if (!savedAttempt) throw new StoryAttemptNotFoundError()

    return savedAttempt.dto
  }
}
