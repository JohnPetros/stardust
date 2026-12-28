import type { Context, Next } from 'hono'

import {
  AdminPasswordDeniedError,
  BackofficeAccessDeniedError,
  BackofficeSessionInvalidError,
} from '@stardust/core/auth/errors'
import {
  AuthenticateBackofficeSessionUseCase,
  VerifyAccountCredentialsUseCase,
  VerifyAdminPasswordUseCase,
} from '@stardust/core/auth/use-cases'
import { HTTP_HEADERS } from '@stardust/core/global/constants'
import { Id } from '@stardust/core/global/structures'

import { ENV } from '@/constants'
import { DrizzleBackofficeSessionsRepository } from '@/database/drizzle/repositories/auth'
import {
  NodeCryptoApiKeySecretProvider,
  SupabaseAccountCredentialsProvider,
} from '@/provision/auth'
import { HonoHttp } from '../HonoHttp'
import type { RateLimitMiddleware } from './RateLimitMiddleware'

export class BackofficeMiddleware {
  // Login only. Who is not an administrator learns it only with the right password.
  verifyCredentials = async (context: Context, next: Next) => {
    const http = new HonoHttp(context)
    const { email, password } = (await http.getBody()) as Credentials
    const useCase = new VerifyAccountCredentialsUseCase(
      this.createCredentialsProvider(http),
    )
    const { accountId } = await useCase.execute({ email, password })
    this.authorizeAdmin(context, accountId)

    await next()
  }

  verifySession = async (context: Context, next: Next) => {
    const http = new HonoHttp(context)
    const { sessionId, accountId } = await this.authenticateSession(http)
    this.authorizeAdmin(context, accountId)
    http.extendBody({ sessionId })

    return this.limitByAccount(context, next)
  }

  // Under staging rules the session is enough, and the credentials are ignored.
  verifyPlanPassword = async (context: Context, next: Next) => {
    if (ENV.environment === 'production') await this.verifyAdminPassword(context)

    await next()
  }

  private async verifyAdminPassword(context: Context): Promise<void> {
    const http = new HonoHttp(context)
    const { credentials } = (await http.getBody()) as { credentials?: Credentials }
    if (!credentials) throw new AdminPasswordDeniedError()

    const useCase = new VerifyAdminPasswordUseCase(this.createCredentialsProvider(http))
    await useCase.execute({
      accountId: await http.getAccountId(),
      email: credentials.email,
      password: credentials.password,
    })
  }

  private async authenticateSession(http: HonoHttp<Context>) {
    const code = http.getHeader(HTTP_HEADERS.xBackofficeSession)
    if (!code) throw new BackofficeSessionInvalidError()

    const repository = new DrizzleBackofficeSessionsRepository(http.getDatabase(), {
      kind: 'public',
    })
    const useCase = new AuthenticateBackofficeSessionUseCase(
      repository,
      new NodeCryptoApiKeySecretProvider(),
    )

    return useCase.execute({ code })
  }

  private createCredentialsProvider(http: HonoHttp<Context>) {
    return new SupabaseAccountCredentialsProvider(http.getSupabase())
  }

  private authorizeAdmin(context: Context, accountId: string): void {
    if (!ENV.godAccountIds.includes(accountId)) throw new BackofficeAccessDeniedError()

    context.set('account', {
      id: accountId,
      email: '',
      name: '',
      isAuthenticated: true,
    })
    context.set('databaseAccess', { kind: 'god', accountId: Id.create(accountId) })
  }

  private limitByAccount(context: Context, next: Next) {
    const rateLimiter = (context as Context<any>).get('rateLimiter') as
      | RateLimitMiddleware
      | undefined
    if (rateLimiter) return rateLimiter.limitByAccount(context, next)
    return next()
  }
}

type Credentials = {
  email: string
  password: string
}
