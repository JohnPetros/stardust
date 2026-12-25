import { Hono, type Context } from 'hono'
import { z } from 'zod'

import {
  CloseBackofficeSessionUseCase,
  OpenBackofficeSessionUseCase,
} from '@stardust/core/auth/use-cases'
import {
  ApplyStarRenameUseCase,
  GetAppliedPlanUseCase,
  PreviewStarRenameUseCase,
} from '@stardust/core/backoffice/use-cases'
import type { RestResponse } from '@stardust/core/global/responses'
import { ListGalaxyTreeUseCase } from '@stardust/core/space/use-cases'
import {
  applyPlanSchema,
  openBackofficeSessionSchema,
  previewStarRenameSchema,
} from '@stardust/validation/backoffice/schemas'
import { idSchema } from '@stardust/validation/global/schemas'

import type { DrizzleDatabase } from '@/database/drizzle/DrizzleClient'
import { DrizzleBackofficeSessionsRepository } from '@/database/drizzle/repositories/auth'
import { DrizzleAppliedPlansRepository } from '@/database/drizzle/repositories/backoffice'
import {
  DrizzleGalaxiesRepository,
  DrizzlePlanetsRepository,
  DrizzleStarRenamesRepository,
} from '@/database/drizzle/repositories/space'
import { NodeCryptoApiKeySecretProvider } from '@/provision/auth'
import {
  ApplyStarRenameController,
  CloseBackofficeSessionController,
  FetchAppliedPlanController,
  ListGalaxyTreeController,
  OpenBackofficeSessionController,
  PreviewStarRenameController,
} from '@/rest/controllers/backoffice'
import { HonoHttp } from '../../HonoHttp'
import { HonoRouter } from '../../HonoRouter'
import { BackofficeMiddleware, ValidationMiddleware } from '../../middlewares'

export class BackofficeRouter extends HonoRouter {
  private readonly router = new Hono().basePath('/backoffice')
  private readonly backoffice = new BackofficeMiddleware()
  private readonly validation = new ValidationMiddleware()

  private registerOpenSessionRoute(): void {
    this.router.post(
      '/sessions',
      this.validation.validate('json', openBackofficeSessionSchema),
      this.backoffice.verifyCredentials,
      async (context) => {
        const http = new HonoHttp(context)
        const useCase = new OpenBackofficeSessionUseCase(
          this.sessionsRepository(http),
          new NodeCryptoApiKeySecretProvider(),
        )
        return http.sendResponse(
          await new OpenBackofficeSessionController(useCase).handle(http),
        )
      },
    )
  }

  private registerCloseSessionRoute(): void {
    this.router.delete(
      '/sessions/current',
      this.backoffice.verifySession,
      async (context) => {
        const http = new HonoHttp(context)
        const useCase = new CloseBackofficeSessionUseCase(this.sessionsRepository(http))
        return http.sendResponse(
          await new CloseBackofficeSessionController(useCase).handle(http),
        )
      },
    )
  }

  private registerListGalaxiesRoute(): void {
    this.router.get('/galaxies', this.backoffice.verifySession, async (context) => {
      const http = new HonoHttp(context)
      const useCase = new ListGalaxyTreeUseCase(
        new DrizzleGalaxiesRepository(http.getDatabase(), http.getDatabaseAccess()),
        new DrizzlePlanetsRepository(http.getDatabase(), http.getDatabaseAccess()),
      )
      return http.sendResponse(await new ListGalaxyTreeController(useCase).handle(http))
    })
  }

  private registerPreviewStarRenameRoute(): void {
    this.router.post(
      '/star-renames/preview',
      this.backoffice.verifySession,
      this.validation.validate('json', previewStarRenameSchema),
      async (context) => {
        const http = new HonoHttp(context)
        const useCase = new PreviewStarRenameUseCase(
          this.starRenamesRepository(http),
          this.appliedPlansRepository(http),
        )
        return http.sendResponse(
          await new PreviewStarRenameController(useCase).handle(http),
        )
      },
    )
  }

  private registerApplyPlanRoute(): void {
    this.router.post(
      '/plans/:planId/apply',
      this.backoffice.verifySession,
      this.validation.validate('param', planParamsSchema),
      this.validation.validate('json', applyPlanSchema),
      this.backoffice.verifyPlanPassword,
      async (context) => {
        const http = new HonoHttp(context)
        return http.sendResponse(await this.applyPlan(http))
      },
    )
  }

  // The lock, the record of the plan and the new label stand or fall together.
  private applyPlan(http: HonoHttp<Context>): Promise<RestResponse> {
    return http.getDatabase().transaction(async (transaction) => {
      const useCase = new ApplyStarRenameUseCase(
        this.starRenamesRepository(http, transaction),
        this.appliedPlansRepository(http, transaction),
      )
      return new ApplyStarRenameController(useCase).handle(http)
    })
  }

  private registerFetchPlanRoute(): void {
    this.router.get(
      '/plans/:planId',
      this.backoffice.verifySession,
      this.validation.validate('param', planParamsSchema),
      async (context) => {
        const http = new HonoHttp(context)
        const useCase = new GetAppliedPlanUseCase(this.appliedPlansRepository(http))
        return http.sendResponse(
          await new FetchAppliedPlanController(useCase).handle(http),
        )
      },
    )
  }

  private sessionsRepository<C extends Context>(http: HonoHttp<C>) {
    return new DrizzleBackofficeSessionsRepository(
      http.getDatabase(),
      http.getDatabaseAccess(),
    )
  }

  private starRenamesRepository<C extends Context>(
    http: HonoHttp<C>,
    database: DrizzleDatabase = http.getDatabase(),
  ) {
    return new DrizzleStarRenamesRepository(database, http.getDatabaseAccess())
  }

  private appliedPlansRepository<C extends Context>(
    http: HonoHttp<C>,
    database: DrizzleDatabase = http.getDatabase(),
  ) {
    return new DrizzleAppliedPlansRepository(database, http.getDatabaseAccess())
  }

  registerRoutes(): Hono {
    this.registerOpenSessionRoute()
    this.registerCloseSessionRoute()
    this.registerListGalaxiesRoute()
    this.registerPreviewStarRenameRoute()
    this.registerApplyPlanRoute()
    this.registerFetchPlanRoute()
    return this.router
  }
}

const planParamsSchema = z.object({ planId: idSchema })
