import { Id } from '#global/domain/structures/Id'
import { Text } from '#global/domain/structures/Text'
import type { UseCase } from '#global/interfaces/UseCase'
import { BackofficeSession } from '../domain/entities/BackofficeSession'
import type { ApiKeySecretProvider, BackofficeSessionsRepository } from '../interfaces'

type Request = {
  accountId: string
}

type Response = Promise<{
  code: string
  accountId: string
  expiresAt: string
}>

export class OpenBackofficeSessionUseCase implements UseCase<Request, Response> {
  private static readonly CODE_BYTE_LENGTH = 32

  constructor(
    private readonly repository: BackofficeSessionsRepository,
    private readonly secretProvider: ApiKeySecretProvider,
  ) {}

  async execute({ accountId }: Request): Response {
    const code = this.secretProvider.generateToken(
      OpenBackofficeSessionUseCase.CODE_BYTE_LENGTH,
    )
    const session = BackofficeSession.open(
      Text.create(this.secretProvider.hash(code)),
      Id.create(accountId),
      new Date(),
    )

    await this.repository.add(session)

    return {
      code,
      accountId: session.accountId.value,
      expiresAt: session.expiresAt.toISOString(),
    }
  }
}
