import { Id } from '#global/domain/structures/Id'
import type { UseCase } from '#global/interfaces/UseCase'
import type { BackofficeSessionsRepository } from '../interfaces'

type Request = {
  sessionId: string
}

type Response = Promise<void>

export class CloseBackofficeSessionUseCase implements UseCase<Request, Response> {
  constructor(private readonly repository: BackofficeSessionsRepository) {}

  async execute({ sessionId }: Request): Response {
    await this.repository.revoke(Id.create(sessionId), new Date())
  }
}
