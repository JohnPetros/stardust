import type { Id, Integer, Text } from '@stardust/core/global/structures'
import type { LessonService as ILessonService } from '@stardust/core/lesson/interfaces'
import type { RestClient } from '@stardust/core/global/interfaces'
import type { Question } from '@stardust/core/lesson/abstracts'
import type { TextBlockDto } from '@stardust/core/global/entities/dtos'
import type { AudioVoice } from '@stardust/core/lesson/structures'
import type { UserAnswer } from '@stardust/core/global/structures'
import type { BlockAssembly } from '@stardust/core/lesson/structures'
import { StoryAttempt } from '@stardust/core/lesson/entities'

type StoryAttemptMethodName =
  | 'fetchStoryAttempt'
  | 'advanceStoryAttempt'
  | 'registerStoryAttemptIncorrectAnswer'
  | 'registerStoryAttemptApprovedAnswer'
  | 'saveStoryAttemptBlockDraft'
  | 'restartStoryAttempt'
  | 'completeStoryAttempt'

const StoryAttemptMethods = (
  restClient: RestClient,
): Pick<ILessonService, StoryAttemptMethodName> => ({
  async fetchStoryAttempt(starId: Id) {
    return await restClient.get(`/lesson/attempts/star/${starId.value}`)
  },

  async advanceStoryAttempt(starId: Id, position: Integer) {
    return await restClient.patch(`/lesson/attempts/star/${starId.value}/continuation`, {
      position: position.value,
    })
  },

  async registerStoryAttemptIncorrectAnswer(starId: Id, questionPosition: Integer) {
    return await restClient.post(
      `/lesson/attempts/star/${starId.value}/incorrect-answers`,
      { questionPosition: questionPosition.value },
    )
  },

  async registerStoryAttemptApprovedAnswer(
    starId: Id,
    questionPosition: Integer,
    answer: UserAnswer,
  ) {
    return await restClient.post(
      `/lesson/attempts/star/${starId.value}/approved-answers`,
      {
        questionPosition: questionPosition.value,
        answer: StoryAttempt.serializeAnswer(answer),
      },
    )
  },

  async saveStoryAttemptBlockDraft(
    starId: Id,
    questionPosition: Integer,
    assembly: BlockAssembly,
  ) {
    return await restClient.put(
      `/lesson/attempts/star/${starId.value}/block-drafts/${questionPosition.value}`,
      { assembly: assembly.dto },
    )
  },

  async restartStoryAttempt(starId: Id) {
    return await restClient.delete(`/lesson/attempts/star/${starId.value}`)
  },

  async completeStoryAttempt(starId: Id) {
    return await restClient.post(`/lesson/attempts/star/${starId.value}/completion`)
  },
})

export const LessonService = (restClient: RestClient): ILessonService => {
  return {
    async fetchQuestions(starId: Id) {
      return await restClient.get(`/lesson/questions/star/${starId.value}`)
    },

    async fetchAudioVoices() {
      return await restClient.get('/lesson/audio-voices')
    },

    async fetchTextsBlocks(starId: Id) {
      return await restClient.get(`/lesson/text-blocks/star/${starId.value}`)
    },

    async fetchRemainingCodeExplanationUses() {
      return await restClient.get('/lesson/code-explanation/remaining-uses')
    },

    async explainCode(code: string) {
      return await restClient.post('/lesson/code-explanation', { code })
    },

    async updateTextBlocks(starId: Id, textBlocks: TextBlockDto[]) {
      return await restClient.put(`/lesson/text-blocks/star/${starId.value}`, {
        textBlocks,
      })
    },

    async triggerTextBlockAudioGeneration(
      starId: Id,
      blockIndex: Integer,
      voice: AudioVoice,
    ) {
      return await restClient.post(`/lesson/text-blocks/star/${starId.value}/audio`, {
        blockIndex: blockIndex.value,
        voice: voice.value,
      })
    },

    async triggerTextBlocksAudioGenerationInBatch(starId: Id) {
      return await restClient.post(`/lesson/text-blocks/star/${starId.value}/audio/batch`)
    },

    async cancelTextBlockAudioGeneration(starId: Id, blockIndex: Integer) {
      return await restClient.delete<TextBlockDto[]>(
        `/lesson/text-blocks/star/${starId.value}/audio`,
        {
          blockIndex: blockIndex.value,
        },
      )
    },

    async removeTextBlockAudio(starId: Id, blockIndex: Integer) {
      return await restClient.delete<TextBlockDto[]>(
        `/lesson/text-blocks/star/${starId.value}/audio/file`,
        {
          blockIndex: blockIndex.value,
        },
      )
    },

    async cancelTextBlocksAudioGenerationInBatch(starId: Id) {
      return await restClient.delete<TextBlockDto[]>(
        `/lesson/text-blocks/star/${starId.value}/audio/batch`,
      )
    },

    async updateStory(starId: Id, story: Text) {
      return await restClient.put(`/lesson/stories/star/${starId.value}`, { story })
    },

    async updateQuestions(starId: Id, questions: Question[]) {
      return await restClient.put(`/lesson/questions/star/${starId.value}`, {
        questions: questions.map((question) => question.dto),
      })
    },

    ...StoryAttemptMethods(restClient),
  }
}
