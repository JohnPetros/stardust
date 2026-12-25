import { Email } from '#global/domain/structures/Email'
import type { UseCase } from '#global/interfaces/UseCase'
import { InvalidCredentialsError } from '../domain/errors'
import { Password } from '../domain/structures/Password'
import type { AccountCredentialsProvider } from '../interfaces'

type Request = {
  email: string
  password: string
}

type Response = Promise<{
  accountId: string
}>

export class VerifyAccountCredentialsUseCase implements UseCase<Request, Response> {
  constructor(private readonly credentialsProvider: AccountCredentialsProvider) {}

  async execute({ email, password }: Request): Response {
    const accountId = await this.credentialsProvider.verify(
      Email.create(email),
      Password.create(password),
    )
    if (!accountId) throw new InvalidCredentialsError()

    return { accountId: accountId.value }
  }
}
