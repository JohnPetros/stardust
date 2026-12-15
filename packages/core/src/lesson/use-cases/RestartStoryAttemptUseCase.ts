import { Id } from '#global/domain/structures/Id'
import type { UseCase } from '#global/interfaces/UseCase'
import { StoryAttemptNotFoundError } from '../domain/errors/StoryAttemptNotFoundError'
import type { StoryAttemptsRepository } from '../interfaces'

type Request = {
  userId: string
  starId: string
}

type Response = Promise<void>

export class RestartStoryAttemptUseCase implements UseCase<Request, Response> {
  constructor(private readonly attemptsRepository: StoryAttemptsRepository) {}

  async execute(request: Request): Response {
    const attempt = await this.attemptsRepository.findByUserAndStar(
      Id.create(request.userId),
      Id.create(request.starId),
    )

    if (!attempt) throw new StoryAttemptNotFoundError()

    await this.attemptsRepository.remove(attempt)
  }
}
