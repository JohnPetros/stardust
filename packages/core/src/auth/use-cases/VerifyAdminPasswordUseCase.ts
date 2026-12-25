import { Email } from '#global/domain/structures/Email'
import type { UseCase } from '#global/interfaces/UseCase'
import { AdminPasswordDeniedError } from '../domain/errors'
import { Password } from '../domain/structures/Password'
import type { AccountCredentialsProvider } from '../interfaces'

type Request = {
  accountId: string
  email: string
  password: string
}

type Response = Promise<void>

export class VerifyAdminPasswordUseCase implements UseCase<Request, Response> {
  constructor(private readonly credentialsProvider: AccountCredentialsProvider) {}

  async execute({ accountId, email, password }: Request): Response {
    const verifiedAccountId = await this.credentialsProvider.verify(
      Email.create(email),
      Password.create(password),
    )

    if (verifiedAccountId?.value !== accountId) {
      throw new AdminPasswordDeniedError()
    }
  }
}
