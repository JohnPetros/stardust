import type { Id, Integer, Text, UserAnswer } from '#global/domain/structures/index'
import type { RestResponse } from '#global/responses/RestResponse'
import type { TextBlockDto } from '#global/domain/entities/dtos/TextBlockDto'
import type { Question } from '../domain/abstracts'
import type {
  QuestionDto,
  StoryAttemptCompletionDto,
  StoryAttemptDto,
} from '../domain/entities/dtos'
import type { AudioVoice } from '../domain/structures/AudioVoice'
import type { BlockAssembly } from '../domain/structures/BlockAssembly'
import type { AudioVoiceDto } from '../domain/structures/dtos'

export interface LessonService {
  fetchQuestions(starId: Id): Promise<RestResponse<QuestionDto[]>>
  fetchAudioVoices(): Promise<RestResponse<AudioVoiceDto[]>>
  fetchTextsBlocks(starId: Id): Promise<RestResponse<TextBlockDto[]>>
  fetchRemainingCodeExplanationUses(): Promise<RestResponse<{ remainingUses: number }>>
  explainCode(code: string): Promise<RestResponse<{ explanation: string }>>
  updateTextBlocks(
    starId: Id,
    textBlocks: TextBlockDto[],
  ): Promise<RestResponse<TextBlockDto[]>>
  triggerTextBlockAudioGeneration(
    starId: Id,
    blockIndex: Integer,
    voice: AudioVoice,
  ): Promise<RestResponse<TextBlockDto[]>>
  triggerTextBlocksAudioGenerationInBatch(
    starId: Id,
  ): Promise<RestResponse<TextBlockDto[]>>
  cancelTextBlockAudioGeneration(
    starId: Id,
    blockIndex: Integer,
  ): Promise<RestResponse<TextBlockDto[]>>
  removeTextBlockAudio(
    starId: Id,
    blockIndex: Integer,
  ): Promise<RestResponse<TextBlockDto[]>>
  cancelTextBlocksAudioGenerationInBatch(
    starId: Id,
  ): Promise<RestResponse<TextBlockDto[]>>
  updateStory(starId: Id, story: Text): Promise<RestResponse<void>>
  updateQuestions(starId: Id, questions: Question[]): Promise<RestResponse<void>>
  fetchStoryAttempt(starId: Id): Promise<RestResponse<StoryAttemptDto>>
  advanceStoryAttempt(
    starId: Id,
    position: Integer,
  ): Promise<RestResponse<StoryAttemptDto>>
  registerStoryAttemptIncorrectAnswer(
    starId: Id,
    questionPosition: Integer,
  ): Promise<RestResponse<StoryAttemptDto>>
  registerStoryAttemptApprovedAnswer(
    starId: Id,
    questionPosition: Integer,
    answer: UserAnswer,
  ): Promise<RestResponse<StoryAttemptDto>>
  saveStoryAttemptBlockDraft(
    starId: Id,
    questionPosition: Integer,
    assembly: BlockAssembly,
  ): Promise<RestResponse>
  restartStoryAttempt(starId: Id): Promise<RestResponse>
  completeStoryAttempt(starId: Id): Promise<RestResponse<StoryAttemptCompletionDto>>
}
