'use server'

import { z } from 'zod'

import { idSchema } from '@stardust/validation/global/schemas'
import { LessonService } from '@/rest/services/LessonService'
import { SpaceService } from '@/rest/services/SpaceService'

import { NextServerRestClient } from '@/rest/next/NextServerRestClient'
import { NextCall } from '../next/NextCall'
import {
  AccessEndingPageAction,
  FetchLessonStoryAndQuestionsAction,
} from '../actions/lesson'
import { authActionClient } from './clients/authActionClient'

export const fetchLessonStoryAndQuestions = authActionClient
  .inputSchema(
    z.object({
      starId: idSchema,
    }),
  )
  .action(async ({ clientInput, ctx }) => {
    const call = NextCall({
      request: clientInput,
      user: ctx.user,
    })
    // The story attempt changes on every step: a cached read would resume the story wrong.
    const restClient = await NextServerRestClient({ isCacheEnabled: false })
    const service = LessonService(restClient)
    const action = FetchLessonStoryAndQuestionsAction(service)
    return await action.handle(call)
  })

const accessEndingPage = authActionClient.action(async ({ ctx }) => {
  const call = NextCall({
    user: ctx.user,
  })
  const restClient = await NextServerRestClient({ isCacheEnabled: false })
  const service = SpaceService(restClient)
  const action = AccessEndingPageAction(service)
  return await action.handle(call)
})

export { accessEndingPage }
