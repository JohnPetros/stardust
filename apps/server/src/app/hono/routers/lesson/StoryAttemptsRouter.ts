import { type Context, Hono } from 'hono'
import z from 'zod'

import {
  storyAttemptApprovedAnswerSchema,
  storyAttemptBlockDraftSchema,
  storyAttemptContinuationSchema,
  storyAttemptQuestionPositionSchema,
} from '@stardust/validation/lesson/schemas'
import { idSchema } from '@stardust/validation/global/schemas'

import {
  DrizzleQuestionsRepository,
  DrizzleStoryAttemptsRepository,
  DrizzleTextBlocksRepository,
} from '@/database/drizzle/repositories'
import {
  AdvanceStoryAttemptController,
  CompleteStoryAttemptController,
  FetchStoryAttemptController,
  RegisterStoryAttemptApprovedAnswerController,
  RegisterStoryAttemptIncorrectAnswerController,
  RestartStoryAttemptController,
  SaveStoryAttemptBlockDraftController,
} from '@/rest/controllers/lesson'
import {
  AuthMiddleware,
  ProfileMiddleware,
  SpaceMiddleware,
  ValidationMiddleware,
} from '../../middlewares'
import { HonoRouter } from '../../HonoRouter'
import { HonoHttp } from '../../HonoHttp'

const starParamSchema = z.object({ starId: idSchema })
const blockDraftParamSchema = starParamSchema.extend({
  questionPosition: z.coerce.number().int().min(0),
})

export class StoryAttemptsRouter extends HonoRouter {
  private readonly router = new Hono().basePath('/attempts')
  private readonly authMiddleware = new AuthMiddleware()
  private readonly validationMiddleware = new ValidationMiddleware()
  private readonly spaceMiddleware = new SpaceMiddleware()
  private readonly profileMiddleware = new ProfileMiddleware()

  private createRepositories(context: Context) {
    const http = new HonoHttp(context)
    const database = http.getDatabase()
    const access = http.getDatabaseAccess()

    return {
      attemptsRepository: new DrizzleStoryAttemptsRepository(database, access),
      textBlocksRepository: new DrizzleTextBlocksRepository(database, access),
      questionsRepository: new DrizzleQuestionsRepository(database, access),
    }
  }

  private fetchStoryAttemptRoute(): void {
    this.router.get(
      '/star/:starId',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      this.profileMiddleware.appendUserTrailFactsToBody,
      this.spaceMiddleware.verifyStarAccess,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new FetchStoryAttemptController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private advanceStoryAttemptRoute(): void {
    this.router.patch(
      '/star/:starId/continuation',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      this.validationMiddleware.validate('json', storyAttemptContinuationSchema),
      this.spaceMiddleware.verifyStarExists,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new AdvanceStoryAttemptController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private registerStoryAttemptIncorrectAnswerRoute(): void {
    this.router.post(
      '/star/:starId/incorrect-answers',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      this.validationMiddleware.validate('json', storyAttemptQuestionPositionSchema),
      this.spaceMiddleware.verifyStarExists,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new RegisterStoryAttemptIncorrectAnswerController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private registerStoryAttemptApprovedAnswerRoute(): void {
    this.router.post(
      '/star/:starId/approved-answers',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      this.validationMiddleware.validate('json', storyAttemptApprovedAnswerSchema),
      this.spaceMiddleware.verifyStarExists,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new RegisterStoryAttemptApprovedAnswerController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private saveStoryAttemptBlockDraftRoute(): void {
    this.router.put(
      '/star/:starId/block-drafts/:questionPosition',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', blockDraftParamSchema),
      this.validationMiddleware.validate('json', storyAttemptBlockDraftSchema),
      this.spaceMiddleware.verifyStarExists,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new SaveStoryAttemptBlockDraftController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private restartStoryAttemptRoute(): void {
    this.router.delete(
      '/star/:starId',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      async (context) => {
        const http = new HonoHttp(context)
        const { attemptsRepository } = this.createRepositories(context)
        const controller = new RestartStoryAttemptController(attemptsRepository)
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  private completeStoryAttemptRoute(): void {
    this.router.post(
      '/star/:starId/completion',
      this.authMiddleware.verifyAuthentication,
      this.validationMiddleware.validate('param', starParamSchema),
      this.spaceMiddleware.verifyStarExists,
      async (context) => {
        const http = new HonoHttp(context)
        const repositories = this.createRepositories(context)
        const controller = new CompleteStoryAttemptController(
          repositories.attemptsRepository,
          repositories.textBlocksRepository,
          repositories.questionsRepository,
        )
        const response = await controller.handle(http)
        return http.sendResponse(response)
      },
    )
  }

  registerRoutes(): Hono {
    this.fetchStoryAttemptRoute()
    this.advanceStoryAttemptRoute()
    this.registerStoryAttemptIncorrectAnswerRoute()
    this.registerStoryAttemptApprovedAnswerRoute()
    this.saveStoryAttemptBlockDraftRoute()
    this.restartStoryAttemptRoute()
    this.completeStoryAttemptRoute()
    return this.router
  }
}
