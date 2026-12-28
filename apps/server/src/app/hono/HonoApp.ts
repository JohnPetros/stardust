import { type Context, type Next, Hono } from 'hono'
import { serve } from '@hono/node-server'
import { cors } from 'hono/cors'
import { serve as serveInngest } from 'inngest/hono'
import { type SupabaseClient, createClient } from '@supabase/supabase-js'
import { ZodError } from 'zod'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import type { DatabaseAccess } from '@/database/drizzle/DatabaseAccess'
import { Id } from '@stardust/core/global/structures'

import {
  AuthError,
  ConflictError,
  ForbiddenError,
  NotAllowedError,
  NotFoundError,
  ValidationError,
} from '@stardust/core/global/errors'
import { AppError } from '@stardust/core/global/errors'
import { HTTP_HEADERS, HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { AccountDto } from '@stardust/core/auth/entities/dtos'
import type {
  RateLimiterProvider,
  TelemetryProvider,
} from '@stardust/core/global/interfaces'

import { ENV } from '@/constants'
import { inngest } from '@/queue/inngest/inngest'
import {
  AnalyticsFunctions,
  ProfileFunctions,
  SpaceFunctions,
  ShopFunctions,
  RankingFunctions,
  NotificationFunctions,
  StorageFunctions,
  ChallengingFunctions,
  LessonFunctions,
  ManualFunctions,
} from '@/queue/inngest/functions'
import { InngestAmqp } from '@/queue/inngest/InngestAmqp'
import { SentryTelemetryProvider } from '@/provision/telemetry'
import { IORedisRateLimiterProvider } from '@/provision/rate-limiter'
import { DiscordNotificationService } from '@/rest/services'
import { AxiosRestClient } from '@/rest/axios/AxiosRestClient'
import { HonoServer } from './HonoServer'

import {
  AuthRouter,
  ProfileRouter,
  SpaceRouter,
  ShopRouter,
  ChallengingRouter,
  ManualRouter,
  RankingRouter,
  LessonRouter,
  StorageRouter,
  NotificationRouter,
  ConversationRouter,
  ReportingRouter,
  McpRouter,
  HealthRouter,
  BackofficeRouter,
} from './routers'
import { ForumRouter } from './routers/forum'
import { PlaygroundRouter } from './routers/playground/PlaygroundRouter'
import { RateLimitMiddleware } from './middlewares'
import type { RateLimitClock } from './middlewares/RateLimitMiddleware'

declare module 'hono' {
  interface ContextVariableMap {
    databaseAccess: DatabaseAccess
    account: AccountDto
    supabase: SupabaseClient
    inngest: InngestAmqp<void>
    rateLimiter: RateLimitMiddleware
  }
}

export class HonoApp {
  readonly hono = new Hono()
  private readonly telemetryProvider: TelemetryProvider
  private readonly rateLimiterMiddleware: RateLimitMiddleware
  private readonly notificationService = new DiscordNotificationService(
    new AxiosRestClient(ENV.discordWebhookUrl),
  )

  constructor(
    rateLimiterProvider: RateLimiterProvider = new IORedisRateLimiterProvider(),
    telemetryProvider: TelemetryProvider = new SentryTelemetryProvider(),
    rateLimitClock?: RateLimitClock,
    trustedProxyCidrs: readonly string[] = ENV.trustedProxyCidrs,
  ) {
    this.telemetryProvider = telemetryProvider
    this.rateLimiterMiddleware = new RateLimitMiddleware({
      rateLimiterProvider,
      telemetryProvider,
      clock: rateLimitClock,
      trustedProxyCidrs,
    })
  }

  async startServer(port = ENV.port) {
    this.setup()
    const server = await this.startNodeServer({
      serve,
      fetch: this.hono.fetch,
      port,
      mode: ENV.mode,
      baseUrl: ENV.baseUrl,
    })

    return new HonoServer(this.hono, server)
  }

  setup() {
    DrizzleClient.create(ENV.databaseUrl)
    this.setUpCors()
    this.registerMiddlewares()
    this.registerRoutes()
    this.setUpErrorHandler()
  }

  setUpErrorHandler() {
    this.hono.onError(async (error, context) => {
      console.error('Error:', error)

      if (error instanceof AppError) return this.respondToAppError(error, context)

      if (error instanceof ZodError)
        return context.json(
          { title: 'Erro de validação', message: error.issues },
          HTTP_STATUS_CODE.badRequest,
        )

      if (ENV.mode !== 'development') {
        this.telemetryProvider.trackError(error)
        await this.notificationService.sendErrorNotification('server', error.message)
      }

      return context.json(
        {
          title: 'Erro interno do servidor',
          message: 'Ocorreu um erro interno. Tente novamente mais tarde.',
        },
        HTTP_STATUS_CODE.serverError,
      )
    })
  }

  private respondToAppError(error: AppError, context: Context): Response {
    console.error('Error title:', error.title)
    console.error('Error message:', error.message)

    const response = {
      title: error.title,
      message: error.message,
    }

    if (error instanceof AuthError)
      return context.json(response, HTTP_STATUS_CODE.unauthorized)

    if (error instanceof NotFoundError)
      return context.json(response, HTTP_STATUS_CODE.notFound)

    if (error instanceof ForbiddenError)
      return context.json(response, HTTP_STATUS_CODE.forbidden)

    if (error instanceof ConflictError)
      return context.json(response, HTTP_STATUS_CODE.conflict)

    if (error instanceof ValidationError)
      return context.json(response, HTTP_STATUS_CODE.badRequest)

    if (error instanceof NotAllowedError)
      return context.json(response, HTTP_STATUS_CODE.notAllowed)

    return context.json(response, HTTP_STATUS_CODE.serverError)
  }

  private setUpCors() {
    this.hono.use(
      '*',
      cors({
        origin: '*',
        exposeHeaders: Object.values(HTTP_HEADERS),
      }),
    )
  }

  private createRouters() {
    const profileRouter = new ProfileRouter(this)
    const authRouter = new AuthRouter(this)
    const spaceRouter = new SpaceRouter(this)
    const lessonRouter = new LessonRouter(this)
    const shopRouter = new ShopRouter(this)
    const challengingRouter = new ChallengingRouter(this)
    const rankingRouter = new RankingRouter(this)
    const forumRouter = new ForumRouter(this)
    const playgroundRouter = new PlaygroundRouter(this)
    const manualRouter = new ManualRouter(this)
    const storageRouter = new StorageRouter(this)
    const notificationRouter = new NotificationRouter(this)
    const conversationRouter = new ConversationRouter(this)
    const reportingRouter = new ReportingRouter(this)
    const mcpRouter = new McpRouter(this)
    const healthRouter = new HealthRouter(this)
    const backofficeRouter = new BackofficeRouter(this)

    return {
      profileRouter,
      authRouter,
      spaceRouter,
      lessonRouter,
      shopRouter,
      challengingRouter,
      rankingRouter,
      forumRouter,
      playgroundRouter,
      manualRouter,
      storageRouter,
      notificationRouter,
      conversationRouter,
      reportingRouter,
      mcpRouter,
      healthRouter,
      backofficeRouter,
    }
  }

  registerRoutes() {
    const routers = this.createRouters()
    this.registerRootRoutes()
    this.mountAccountAndLearningRoutes(routers)
    this.mountContentAndServiceRoutes(routers)
  }

  private registerRootRoutes() {
    this.hono.get('/live', (context) => {
      return context.json({ status: 'UP' })
    })
    this.hono.get('/', (context) => {
      return context.redirect('/health', HTTP_STATUS_CODE.redirect)
    })
    this.registerInngestRoute()
  }

  private mountAccountAndLearningRoutes(routers: ReturnType<HonoApp['createRouters']>) {
    const {
      healthRouter,
      authRouter,
      profileRouter,
      spaceRouter,
      lessonRouter,
      shopRouter,
      challengingRouter,
      rankingRouter,
    } = routers
    this.hono.route('/', healthRouter.registerRoutes())
    this.hono.route('/', authRouter.registerRoutes())
    this.hono.route('/', profileRouter.registerRoutes())
    this.hono.route('/', spaceRouter.registerRoutes())
    this.hono.route('/', lessonRouter.registerRoutes())
    this.hono.route('/', shopRouter.registerRoutes())
    this.hono.route('/', challengingRouter.registerRoutes())
    this.hono.route('/', rankingRouter.registerRoutes())
  }

  private mountContentAndServiceRoutes(routers: ReturnType<HonoApp['createRouters']>) {
    const {
      forumRouter,
      playgroundRouter,
      manualRouter,
      storageRouter,
      notificationRouter,
      conversationRouter,
      reportingRouter,
      mcpRouter,
      backofficeRouter,
    } = routers
    this.hono.route('/', forumRouter.registerRoutes())
    this.hono.route('/', playgroundRouter.registerRoutes())
    this.hono.route('/', manualRouter.registerRoutes())
    this.hono.route('/', storageRouter.registerRoutes())
    this.hono.route('/', notificationRouter.registerRoutes())
    this.hono.route('/', conversationRouter.registerRoutes())
    this.hono.route('/', reportingRouter.registerRoutes())
    this.hono.route('/', mcpRouter.registerRoutes())
    this.hono.route('/', backofficeRouter.registerRoutes())
  }

  registerMiddlewares() {
    this.hono.use('*', async (context, next) => {
      context.set('rateLimiter', this.rateLimiterMiddleware)
      await next()
    })
    this.hono.use(
      '*',
      this.rateLimiterMiddleware.limitByIp.bind(this.rateLimiterMiddleware),
    )
    this.hono.use('*', this.createSupabaseClient())
    this.hono.use('*', this.createInngestAmqp())
  }

  registerInngestRoute() {
    this.hono.on(['GET', 'PUT', 'POST'], '/inngest', (context) => {
      const database = DrizzleClient.getInstance()
      const profileFunctions = new ProfileFunctions(inngest)
      const analyticsFunctions = new AnalyticsFunctions(inngest)
      const spaceFunctions = new SpaceFunctions(inngest)
      const shopFunctions = new ShopFunctions(inngest)
      const rankingFunctions = new RankingFunctions(inngest)
      const storageFunctions = new StorageFunctions(inngest)
      const notificationFunctions = new NotificationFunctions(inngest)
      const challengingFunctions = new ChallengingFunctions(inngest)
      const manualFunctions = new ManualFunctions(inngest)
      const lessonFunctions = new LessonFunctions(inngest)

      return serveInngest({
        client: inngest,
        functions: [
          ...profileFunctions.getFunctions(database),
          ...analyticsFunctions.getFunctions(),
          ...spaceFunctions.getFunctions(database),
          ...shopFunctions.getFunctions(database),
          ...rankingFunctions.getFunctions(database),
          ...storageFunctions.getFunctions(database),
          ...notificationFunctions.getFunctions(),
          ...challengingFunctions.getFunctions(database),
          ...manualFunctions.getFunctions(),
          ...lessonFunctions.getFunctions(database),
        ],
      })(context as Context<any, any, Record<string, never>>)
    })
  }

  private createSupabaseClient() {
    return async (context: Context, next: Next) => {
      const accessToken = context.req.header('Authorization')?.split(' ')[1]
      const isMcpRoute = context.req.path.startsWith('/mcp')
      const supabase = accessToken
        ? createClient(ENV.supabaseUrl, ENV.supabaseKey, {
            global: {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            },
          })
        : createClient(ENV.supabaseUrl, ENV.supabaseKey)
      context.set('supabase', supabase)
      context.set('databaseAccess', { kind: 'public' })
      if (accessToken && !isMcpRoute) {
        const { data, error } = await supabase.auth.getUser(accessToken)
        if (!error && data.user) {
          context.set('account', {
            id: data.user.id,
            email: data.user.email ?? '',
            name: data.user.user_metadata.name ?? '',
            isAuthenticated: true,
          })
          context.set('databaseAccess', {
            kind: 'user',
            accountId: Id.create(data.user.id),
          })
        }
      }
      await next()
    }
  }

  private createInngestAmqp() {
    return async (context: Context, next: Next) => {
      const inngest = new InngestAmqp()
      context.set('inngest', inngest)
      await next()
    }
  }

  async startNodeServer({ serve, fetch, port, mode, baseUrl }: StartNodeServerParams) {
    for (let portOffset = 0; portOffset < MAX_PORT_ATTEMPTS; portOffset++) {
      const nextPort = port + portOffset
      const result = await this.listenOnPort({
        serve,
        fetch,
        port: nextPort,
        baseUrl,
      }).then(
        (server) => ({ status: 'fulfilled' as const, value: server }),
        (reason) => ({ status: 'rejected' as const, reason }),
      )

      if (result.status === 'fulfilled') return result.value
      if (!this.isAddressInUseError(result.reason) || mode !== 'development')
        throw result.reason

      console.warn(`Port ${nextPort} is already in use. Trying ${nextPort + 1}.`)
    }

    throw new Error(
      `Não foi possível encontrar uma porta disponível após ${MAX_PORT_ATTEMPTS} tentativas.`,
    )
  }

  private isAddressInUseError(error: unknown): error is NodeJS.ErrnoException {
    return error instanceof Error && 'code' in error && error.code === 'EADDRINUSE'
  }

  private listenOnPort({
    serve,
    fetch,
    port,
    baseUrl,
  }: Omit<StartNodeServerParams, 'mode'>): Promise<ServerType> {
    return new Promise((resolve, reject) => {
      let server: ServerType | null = null
      let settled = false

      const settle = (callback: () => void) => {
        if (settled) return

        settled = true
        server?.off('error', handleStartupError)
        callback()
      }

      const handleStartupError = (error: Error) => {
        settle(() => {
          server?.close()
          reject(error)
        })
      }

      const handleListening = (() => {
        settle(() => {
          console.log(`🏢 Server is running on ${baseUrl}`)
          resolve(server as ServerType)
        })
      }) satisfies ListeningListener

      try {
        server = serve({ fetch, port }, handleListening)
        server.once('error', handleStartupError)
      } catch (error) {
        reject(error)
      }
    })
  }
}

const MAX_PORT_ATTEMPTS = 10

type ServeFn = typeof import('@hono/node-server').serve
type ServeOptions = Parameters<ServeFn>[0]
type ListeningListener = Parameters<ServeFn>[1]
type ServerType = ReturnType<ServeFn>

type StartNodeServerParams = {
  serve: ServeFn
  fetch: ServeOptions['fetch']
  port: number
  mode: 'development' | 'production' | 'test'
  baseUrl: string
}
