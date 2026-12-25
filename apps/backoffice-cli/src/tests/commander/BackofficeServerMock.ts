import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

import { AdminPasswordDeniedError } from '@stardust/core/auth/errors'
import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import { Id, Name } from '@stardust/core/global/structures'
import type { GalaxyTreeDto } from '@stardust/core/space/entities/dtos'
import { StarLabel, StarRename } from '@stardust/core/space/structures'

export const ADMIN = {
  email: 'admin@stardust.dev',
  password: 'marked-admin-password',
  accountId: '6f1c2f2e-8d4e-4d5b-9d55-0c9a2b1d7e10',
}

export const OUTSIDER = {
  email: 'outsider@stardust.dev',
  password: 'marked-outsider-password',
  accountId: '7a2d3e4f-8d4e-4d5b-9d55-0c9a2b1d7e11',
}

export const STAR_ID = '0b0c5c0e-9a55-4f3e-8a8e-3a1f3a2a9d01'
export const OTHER_STAR_ID = '0b0c5c0e-9a55-4f3e-8a8e-3a1f3a2a9d02'

export type ReceivedRequest = {
  method: string
  path: string
  sessionCode?: string
  body?: Record<string, any>
}

/** What happens to the next request for a route. */
export type Interruption =
  | 'drop-before'
  | 'drop-after'
  | 'hang'
  | 'trickle'
  | {
      status: number
      body?: unknown
      headers?: Record<string, string>
      isApplied?: boolean
    }

type AppliedPlan = { operation: StarRenameOperationDto; appliedAt: string }

type Answer = { status: number; body?: unknown }

function refusal(status: number, message: string): Answer {
  return { status, body: { title: 'Erro', message } }
}

async function readBody(request: IncomingMessage) {
  let content = ''
  for await (const chunk of request) content += chunk

  return content ? JSON.parse(content) : undefined
}

export class BackofficeServerMock {
  readonly requests: ReceivedRequest[] = []
  readonly appliedPlans = new Map<string, AppliedPlan>()
  readonly sessionCodes = new Map<string, { isRevoked: boolean }>()
  isPasswordRequired = false
  readonly stars = [
    {
      id: STAR_ID,
      number: 1,
      name: 'Variáveis',
      slug: 'variaveis-trilha-anterior',
      isAvailable: true,
    },
    {
      id: OTHER_STAR_ID,
      number: 2,
      name: 'Condicionais',
      slug: 'condicionais',
      isAvailable: false,
    },
  ]
  private readonly interruptions: { route: string; value: Interruption }[] = []
  private readonly server = createServer((request, response) => {
    void this.handle(request, response)
  })

  private constructor(private readonly codePrefix: string) {}

  static async start(codePrefix: string): Promise<BackofficeServerMock> {
    const mock = new BackofficeServerMock(codePrefix)
    await new Promise<void>((resolve) => mock.server.listen(0, '127.0.0.1', resolve))

    return mock
  }

  get url(): string {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`
  }

  get star() {
    return this.stars[0] as (typeof this.stars)[number]
  }

  /** `route` is a method and a path prefix, such as `POST /backoffice/plans`. */
  interrupt(route: string, value: Interruption): void {
    this.interruptions.push({ route, value })
  }

  requestsTo(route: string): ReceivedRequest[] {
    return this.requests.filter(({ method, path }) =>
      `${method} ${path}`.startsWith(route),
    )
  }

  async close(): Promise<void> {
    this.server.closeAllConnections()
    await new Promise((resolve) => this.server.close(resolve))
  }

  private async handle(request: IncomingMessage, response: ServerResponse) {
    const received: ReceivedRequest = {
      method: request.method ?? '',
      path: request.url ?? '',
      sessionCode: request.headers['x-backoffice-session'] as string | undefined,
      body: await readBody(request),
    }
    this.requests.push(received)

    const interruption = this.takeInterruption(received)
    if (interruption === 'hang') return
    if (interruption === 'trickle') return this.trickle(response)
    if (interruption === 'drop-before') return void request.socket.destroy()
    if (interruption === 'drop-after') {
      this.route(received)
      return void request.socket.destroy()
    }
    if (interruption) {
      if (interruption.isApplied) this.route(received)
      return this.send(response, interruption, interruption.headers)
    }

    this.send(response, this.route(received))
  }

  // An answer that keeps arriving and never ends: the connection is never silent.
  private trickle(response: ServerResponse): void {
    response.writeHead(200)
    const timer = setInterval(() => response.write(' '), 20)
    response.on('close', () => clearInterval(timer))
  }

  private takeInterruption({ method, path }: ReceivedRequest) {
    const index = this.interruptions.findIndex(({ route }) =>
      `${method} ${path}`.startsWith(route),
    )
    if (index < 0) return null

    return this.interruptions.splice(index, 1)[0]?.value ?? null
  }

  private send(
    response: ServerResponse,
    { status, body }: Answer,
    headers: Record<string, string> = {},
  ) {
    response.writeHead(status, { 'Content-Type': 'application/json', ...headers })
    if (body === undefined) return void response.end()

    response.end(typeof body === 'string' ? body : JSON.stringify(body))
  }

  private route(request: ReceivedRequest): Answer {
    const route = `${request.method} ${request.path}`
    if (route === 'POST /backoffice/sessions') return this.openSession(request)

    const session = this.sessionCodes.get(request.sessionCode ?? '')
    if (!session || session.isRevoked) return refusal(401, 'Sessão inválida')

    if (route === 'DELETE /backoffice/sessions/current') {
      session.isRevoked = true
      return { status: 204 }
    }
    if (route === 'GET /backoffice/galaxies') {
      return { status: 200, body: this.getGalaxies() }
    }
    if (route === 'POST /backoffice/star-renames/preview') {
      return this.preview(request.body ?? {})
    }
    const apply = /^POST \/backoffice\/plans\/([^/]+)\/apply$/.exec(route)
    if (apply) return this.apply(apply[1] as string, request.body ?? {})

    const plan = this.appliedPlans.get(request.path.split('/').at(-1) as string)
    return {
      status: 200,
      body: { isApplied: Boolean(plan), appliedAt: plan?.appliedAt ?? null },
    }
  }

  private openSession({ body }: ReceivedRequest): Answer {
    const account = [ADMIN, OUTSIDER].find(
      ({ email, password }) => email === body?.email && password === body?.password,
    )
    if (!account) return refusal(401, 'E-mail ou senha incorretos')
    if (account !== ADMIN) {
      return refusal(403, 'Esta conta não tem acesso ao Backoffice')
    }

    const code = `${this.codePrefix}-marked-code-${this.sessionCodes.size + 1}`
    this.sessionCodes.set(code, { isRevoked: false })
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    return { status: 201, body: { code, accountId: account.accountId, expiresAt } }
  }

  private getGalaxies(): GalaxyTreeDto[] {
    const planet = { id: 'planet', name: 'Planeta Lógica', position: 1 }

    return [
      {
        id: 'galaxy',
        name: 'Via Láctea',
        slug: 'via-lactea',
        position: 1,
        status: 'published',
        planets: [{ ...planet, stars: this.stars }],
      },
    ]
  }

  private preview(body: Record<string, any>): Answer {
    const star = this.stars.find(({ id }) => id === body.starId)
    if (!star) return refusal(404, 'Estrela não encontrada')

    try {
      const current = StarLabel.create(star)
      const starId = Id.create(star.id)
      let rename: StarRename
      if (body.restoredPlanId) {
        const plan = this.appliedPlans.get(body.restoredPlanId)
        if (!plan) return refusal(404, 'Não há registro desse plano')
        const previous = StarLabel.create(plan.operation.current)
        rename = StarRename.toPrevious(starId, current, previous)
      } else {
        rename = StarRename.toName(starId, current, Name.create(body.name))
      }
      if (this.isSlugInUse(rename.next.slug.value, star.id)) {
        return refusal(409, 'O link desse nome já é usado por outra estrela')
      }

      const operation = {
        type: 'star-rename' as const,
        ...rename.dto,
        restoredPlanId: body.restoredPlanId,
      }
      const isPasswordRequired = this.isPasswordRequired
      return { status: 200, body: { operation, isPasswordRequired } }
    } catch (error) {
      return refusal(409, (error as Error).message)
    }
  }

  private apply(planId: string, body: Record<string, any>): Answer {
    const { operation, credentials } = body
    const isDenied =
      this.isPasswordRequired &&
      (credentials?.email !== ADMIN.email || credentials?.password !== ADMIN.password)
    if (isDenied) return refusal(403, new AdminPasswordDeniedError().message)
    if (this.appliedPlans.has(planId)) return refusal(409, 'Este plano já foi aplicado')

    const star = this.stars.find(({ id }) => id === operation.starId)
    if (star?.name !== operation.current.name || star?.slug !== operation.current.slug) {
      return refusal(409, 'A estrela mudou desde a preparação do plano')
    }

    Object.assign(star as object, operation.next)
    const appliedAt = new Date().toISOString()
    this.appliedPlans.set(planId, { operation, appliedAt })

    return { status: 200, body: { id: planId, operation, appliedAt } }
  }

  private isSlugInUse(slug: string, starId: string): boolean {
    return this.stars.some((star) => star.slug === slug && star.id !== starId)
  }
}
