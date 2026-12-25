import { Text } from '#global/domain/structures/Text'
import type { UseCase } from '#global/interfaces/UseCase'
import { BackofficeSessionInvalidError } from '../domain/errors'
import type { ApiKeySecretProvider, BackofficeSessionsRepository } from '../interfaces'

type Request = {
  code: string
}

type Response = Promise<{
  sessionId: string
  accountId: string
}>

export class AuthenticateBackofficeSessionUseCase implements UseCase<Request, Response> {
  constructor(
    private readonly repository: BackofficeSessionsRepository,
    private readonly secretProvider: ApiKeySecretProvider,
  ) {}

  async execute({ code }: Request): Response {
    const codeHash = Text.create(this.secretProvider.hash(code))
    const session = await this.repository.findByHash(codeHash)

    if (!session?.isActiveAt(new Date()).isTrue) {
      throw new BackofficeSessionInvalidError()
    }

    return {
      sessionId: session.id.value,
      accountId: session.accountId.value,
    }
  }
}
