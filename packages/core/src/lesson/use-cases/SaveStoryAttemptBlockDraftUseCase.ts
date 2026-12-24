import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import { Id } from '#global/domain/structures/Id'
import { Integer } from '#global/domain/structures/Integer'
import type { UseCase } from '#global/interfaces/UseCase'
import { StoryAttemptNotFoundError } from '../domain/errors/StoryAttemptNotFoundError'
import { BlockAssembly } from '../domain/structures/BlockAssembly'
import { StorySequence } from '../domain/structures/StorySequence'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../interfaces'

type Request = {
  userId: string
  starId: string
  questionPosition: number
  assembly: BlockAssemblyDto
}

type Response = Promise<void>

export class SaveStoryAttemptBlockDraftUseCase implements UseCase<Request, Response> {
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

    const questionPosition = Integer.create(
      request.questionPosition,
      'Posição da questão',
    )
    attempt.ensureCanSaveBlockDraft(
      questionPosition,
      StorySequence.createFromContent(textBlocks, questions),
    )

    await this.attemptsRepository.saveBlockDraft(
      attempt,
      questionPosition,
      BlockAssembly.create(request.assembly),
    )
  }
}
