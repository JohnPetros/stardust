import type { Action, Call } from '@stardust/core/global/interfaces'
import type { LessonService } from '@stardust/core/lesson/interfaces'
import type { TextBlockDto } from '@stardust/core/global/entities/dtos'
import type { QuestionDto, StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import { Id } from '@stardust/core/global/structures'

type Request = {
  starId: string
}

type Response = {
  questions: QuestionDto[]
  textsBlocks: TextBlockDto[]
  storyAttempt: StoryAttemptDto
}

export const FetchLessonStoryAndQuestionsAction = (
  service: LessonService,
): Action<Request, Response> => {
  return {
    async handle(call: Call<Request>) {
      const { starId: starIdValue } = call.getRequest()
      const starId = Id.create(starIdValue)

      const [questionsResponse, textsBlocksResponse, storyAttemptResponse] =
        await Promise.all([
          service.fetchQuestions(starId),
          service.fetchTextsBlocks(starId),
          service.fetchStoryAttempt(starId),
        ])

      if (questionsResponse.isFailure) questionsResponse.throwError()
      const questions = questionsResponse.body

      if (textsBlocksResponse.isFailure) textsBlocksResponse.throwError()
      const textsBlocks = textsBlocksResponse.body

      if (storyAttemptResponse.isFailure) storyAttemptResponse.throwError()
      const storyAttempt = storyAttemptResponse.body

      return {
        questions,
        textsBlocks,
        storyAttempt,
      }
    },
  }
}
