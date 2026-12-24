import { type RefObject, useEffect, useRef, useState } from 'react'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { TextBlockDto } from '@stardust/core/global/entities/dtos'
import type { RestResponse } from '@stardust/core/global/responses'
import { Id, type Integer, UserAnswer } from '@stardust/core/global/structures'
import { StoryAttempt } from '@stardust/core/lesson/entities'
import type {
  QuestionDto,
  StoryAttemptCompletionDto,
  StoryAttemptDto,
} from '@stardust/core/lesson/entities/dtos'
import { QuestionFactory } from '@stardust/core/lesson/factories'
import type { LessonService } from '@stardust/core/lesson/interfaces'
import type { Question } from '@stardust/core/lesson/abstracts'
import type {
  BlockAssemblyQuestion,
  BlockExecutionQuestion,
} from '@stardust/core/lesson/entities'
import {
  StorySequence,
  type StorySequenceItem,
  TextBlock,
} from '@stardust/core/lesson/structures'
import type { StarRewardingPayload } from '@stardust/core/profile/types'
import type { StorageService } from '@stardust/core/storage/interfaces'

import { COOKIES, ROUTES, STORAGE } from '@/constants'
import { useLocalStorage } from '@/ui/global/hooks/useLocalStorage'
import { useSecondsCounter } from '@/ui/global/hooks/useSecondsCounter'
import { lessonStore, useLessonStore } from '@/ui/lesson/stores/LessonStore'
import {
  getCurrentStoryItem,
  isAnswerApproved,
} from '@/ui/lesson/stores/LessonStore/getCurrentStoryItem'
import { INITIAL_LESSON_STATE } from '@/ui/lesson/stores/LessonStore/constants'
import { useStoryAudioFiles } from './useStoryAudioFiles'
import { getSceneTransitionName, useStoryViewTransition } from './useStoryViewTransition'

const SAVE_ERROR_MESSAGE = 'Não foi possível salvar seu progresso.'
const TRANSITION_DURATION_IN_MS = 1000

/** Kept apart from the challenge counter, so leaving a story adds no time elsewhere. */
export function getStorySecondsKey(starId: string) {
  return `${STORAGE.keys.secondsCounter}:story:${starId}`
}

type Toast = {
  showError: (message: string) => void
}

type QueueParams = {
  starId: string
  lessonService: LessonService
  toast: Toast
}

type Params = QueueParams & {
  questionsDto: QuestionDto[]
  textsBlocksDto: TextBlockDto[]
  storyAttemptDto: StoryAttemptDto
  storageService: StorageService
  goTo: (route: string) => void
  setCookieAndRedirect: (input: {
    key: string
    value: string
    route: typeof ROUTES.rewarding.star
  }) => void
}

/**
 * The Lottie that follows the reading at the current position. Its key changes with the
 * Lottie and with a new attempt, never by just advancing.
 */
function getHighlight(
  sequence: StorySequence | null,
  attempt: StoryAttempt | null,
  currentItem: StorySequenceItem | null,
) {
  if (!sequence || !attempt || !currentItem) return null

  const item = sequence.getHighlightedItem(currentItem.position)
  if (!item?.textBlock) return null

  return {
    key: `${attempt.id.value}:${item.position.value}`,
    textBlock: item.textBlock,
    transitionName: getSceneTransitionName(item.position.value),
  }
}

/** The last step leaves the page, so it is never animated. */
function changesHighlight(
  sequence: StorySequence,
  attempt: StoryAttempt,
  nextAttempt: StoryAttempt,
  userAnswer: UserAnswer,
) {
  if (nextAttempt.continuationPosition.isEqualTo(sequence.blocksCount).isTrue)
    return false

  const getKey = (step: StoryAttempt) =>
    getHighlight(sequence, step, getCurrentStoryItem(sequence, step, userAnswer))?.key

  return getKey(attempt) !== getKey(nextAttempt)
}
function getFeedbackMessage(userAnswer: UserAnswer) {
  if (userAnswer.isVerified.isFalse) return ''

  return userAnswer.isCorrect.isTrue
    ? 'Resposta correta!'
    : 'Resposta incorreta. A nave perdeu 1 de energia.'
}

/** The explanation of the verification, which only the block questions have. */
function getFeedbackDetail(
  question: Question | null | undefined,
  userAnswer: UserAnswer,
) {
  if (userAnswer.isVerified.isFalse || !question?.type.startsWith('block-')) return null

  const blockQuestion = question as BlockAssemblyQuestion | BlockExecutionQuestion
  // The footer writes plain text: the marks that highlight a word in the content go away.
  const feedback = blockQuestion
    .getFeedbackFor(userAnswer)
    .replace(/\*(\S(?:[^*]*\S)?)\*/g, '$1')

  return userAnswer.isCorrect.isTrue
    ? feedback
    : `${feedback} A nave perdeu 1 de energia.`
}

/** Puts the attempt read from the Server in the store, while the page is open. */
function useStoryAttemptReplacement() {
  const { getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { setAttempt } = getAttemptSlice()
  const { setUserAnswer } = getUserAnswerSlice()
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  return function replaceAttempt(attemptDto: StoryAttemptDto) {
    if (!isMountedRef.current) return

    const serverAttempt = StoryAttempt.create(attemptDto)
    const { attempt } = lessonStore.getState()
    const hasMoved = attempt?.continuationPosition.isDifferentFrom(
      serverAttempt.continuationPosition,
    ).isTrue

    if (hasMoved) setUserAnswer(UserAnswer.create())
    setAttempt(serverAttempt)
  }
}

/** Sends the attempt writes of this tab one at a time, in the order they were made. */
function useStoryAttemptQueue({ starId, lessonService, toast }: QueueParams) {
  const { getUserAnswerSlice } = useLessonStore()
  const { setUserAnswer } = getUserAnswerSlice()
  const replaceAttempt = useStoryAttemptReplacement()
  const queueRef = useRef<Promise<void>>(Promise.resolve())
  const generationRef = useRef(0)
  const lastWriteRef = useRef(0)

  function showSaveError() {
    toast.showError(SAVE_ERROR_MESSAGE)
  }

  async function reloadAttempt() {
    generationRef.current += 1
    const response = await lessonService.fetchStoryAttempt(Id.create(starId))
    // Writes made while reading were based on the discarded state.
    generationRef.current += 1

    if (response.isFailure) return showSaveError()

    setUserAnswer(UserAnswer.create())
    replaceAttempt(response.body)
  }

  async function sendWrite(
    write: () => Promise<RestResponse<StoryAttemptDto>>,
    writeId: number,
  ) {
    try {
      const response = await write()

      if (response.statusCode === HTTP_STATUS_CODE.conflict) return await reloadAttempt()
      if (response.isFailure) return showSaveError()

      // An older response would undo the writes still waiting in the queue.
      if (writeId === lastWriteRef.current) replaceAttempt(response.body)
    } catch {
      showSaveError()
    }
  }

  function enqueueWrite(write: () => Promise<RestResponse<StoryAttemptDto>>) {
    const generation = generationRef.current
    lastWriteRef.current += 1
    const writeId = lastWriteRef.current

    queueRef.current = queueRef.current.then(async () => {
      if (generation === generationRef.current) await sendWrite(write, writeId)
    })
  }

  function waitForWrites() {
    return queueRef.current
  }

  return { enqueueWrite, waitForWrites, reloadAttempt, showSaveError }
}

type ActionParams = {
  starId: string
  lessonService: LessonService
  queue: ReturnType<typeof useStoryAttemptQueue>
}

type ExclusiveActionParams = ActionParams & {
  /** Shared by the actions that cannot overlap: completing and restarting. */
  isBusyRef: RefObject<boolean>
}

type CompletionParams = ExclusiveActionParams & Pick<Params, 'setCookieAndRedirect'>

function createRewardingPayload(
  { questionsCount, incorrectAnswersCount }: StoryAttemptCompletionDto,
  starId: string,
  secondsCount: number,
): StarRewardingPayload {
  return { questionsCount, incorrectAnswersCount, secondsCount, starId }
}

function useStoryCompletion({
  starId,
  lessonService,
  queue,
  isBusyRef,
  setCookieAndRedirect,
}: CompletionParams) {
  const [isCounting, setIsCounting] = useState(true)
  const [isCompleting, setIsCompleting] = useState(false)
  const secondsKey = getStorySecondsKey(starId)
  const secondsCounter = useLocalStorage(secondsKey)
  useSecondsCounter(isCounting, secondsKey)

  // The action redirects by itself: setting the cookie alone would re-render this route,
  // and reading the attempt again would create a new one for the completed story.
  function goToReward(completion: StoryAttemptCompletionDto) {
    const secondsCount = Number(secondsCounter.get())
    const rewardingPayload = createRewardingPayload(completion, starId, secondsCount)

    setIsCounting(false)
    secondsCounter.remove()
    setCookieAndRedirect({
      key: COOKIES.keys.rewardingPayload,
      value: JSON.stringify(rewardingPayload),
      route: ROUTES.rewarding.star,
    })
  }

  async function saveCompletion() {
    await queue.waitForWrites()
    const { sequence, attempt } = lessonStore.getState()
    // A `409` in the queue may have moved the attempt back.
    const isAtEnd =
      sequence && attempt?.continuationPosition.isEqualTo(sequence.blocksCount).isTrue
    if (!isAtEnd) return false

    const response = await lessonService.completeStoryAttempt(Id.create(starId))

    if (response.statusCode === HTTP_STATUS_CODE.conflict) {
      await queue.reloadAttempt()
      return false
    }

    if (response.isFailure) {
      queue.showSaveError()
      return false
    }

    goToReward(response.body)
    return true
  }

  async function completeStory() {
    isBusyRef.current = true
    setIsCompleting(true)
    let isCompleted = false

    try {
      isCompleted = await saveCompletion()
    } catch {
      queue.showSaveError()
    }

    if (isCompleted) return

    isBusyRef.current = false
    setIsCompleting(false)
  }

  return { isCompleting, completeStory }
}

function useStoryRestart({
  starId,
  lessonService,
  queue,
  isBusyRef,
}: ExclusiveActionParams) {
  const [isRestarting, setIsRestarting] = useState(false)
  const { getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { setAttempt } = getAttemptSlice()
  const { setUserAnswer } = getUserAnswerSlice()
  const secondsCounter = useLocalStorage(getStorySecondsKey(starId))

  async function restartStory() {
    const id = Id.create(starId)
    await queue.waitForWrites()

    const restartResponse = await lessonService.restartStoryAttempt(id)
    const isAlreadyRestarted = restartResponse.statusCode === HTTP_STATUS_CODE.notFound
    if (restartResponse.isFailure && !isAlreadyRestarted) return queue.showSaveError()

    const attemptResponse = await lessonService.fetchStoryAttempt(id)
    if (attemptResponse.isFailure) return queue.showSaveError()

    secondsCounter.remove()
    setUserAnswer(UserAnswer.create())
    setAttempt(StoryAttempt.create(attemptResponse.body))
  }

  async function handleRestart() {
    if (isBusyRef.current) return

    isBusyRef.current = true
    setIsRestarting(true)

    try {
      await restartStory()
    } catch {
      queue.showSaveError()
    }

    isBusyRef.current = false
    setIsRestarting(false)
  }

  return { isRestarting, handleRestart }
}

function useStoryAnswer({ starId, lessonService, queue }: ActionParams) {
  const { getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { setAttempt } = getAttemptSlice()
  const { setUserAnswer } = getUserAnswerSlice()

  function approveAnswer(
    attempt: StoryAttempt,
    position: Integer,
    answer: UserAnswer,
    sequence: StorySequence,
  ) {
    attempt.registerApprovedAnswer(position, answer, sequence)
    setUserAnswer(answer)
    queue.enqueueWrite(() =>
      lessonService.registerStoryAttemptApprovedAnswer(
        Id.create(starId),
        position,
        answer,
      ),
    )
  }

  function rejectAnswer(
    attempt: StoryAttempt,
    position: Integer,
    answer: UserAnswer,
    sequence: StorySequence,
  ) {
    attempt.registerIncorrectAnswer(position, sequence)
    setUserAnswer(answer)
    queue.enqueueWrite(() =>
      lessonService.registerStoryAttemptIncorrectAnswer(Id.create(starId), position),
    )
  }

  function handleVerify() {
    const { sequence, attempt, userAnswer } = lessonStore.getState()
    if (!sequence || !attempt || attempt.hasEnergy.isFalse) return

    const currentItem = getCurrentStoryItem(sequence, attempt, userAnswer)
    const question = currentItem?.question
    const canVerify = userAnswer.isAnswered.isTrue && userAnswer.isVerified.isFalse
    if (!currentItem || !question || !canVerify) return

    const nextAttempt = StoryAttempt.create(attempt.dto)
    const verifiedAnswer = UserAnswer.create(userAnswer.value).becomeVerified()

    if (question.verifyUserAnswer(userAnswer).isTrue) {
      const approvedAnswer = verifiedAnswer.becomeCorrect()
      approveAnswer(nextAttempt, currentItem.position, approvedAnswer, sequence)
    } else {
      rejectAnswer(nextAttempt, currentItem.position, verifiedAnswer, sequence)
    }

    setAttempt(nextAttempt)
  }

  function handleRetry() {
    const { userAnswer } = lessonStore.getState()
    if (userAnswer.isVerified.isFalse || userAnswer.isCorrect.isTrue) return

    setUserAnswer(UserAnswer.create())
  }

  return { handleVerify, handleRetry }
}

type StoryLoadingParams = Pick<
  Params,
  'starId' | 'questionsDto' | 'textsBlocksDto' | 'storyAttemptDto'
>

function useStoryLoading({
  starId,
  questionsDto,
  textsBlocksDto,
  storyAttemptDto,
}: StoryLoadingParams) {
  const initializedStarIdRef = useRef<string | null>(null)
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { setSequence } = getSequenceSlice()
  const { setAttempt } = getAttemptSlice()
  const { setUserAnswer } = getUserAnswerSlice()

  useEffect(() => {
    // The route re-renders after server actions; the attempt in the store is newer.
    if (initializedStarIdRef.current === starId) return
    initializedStarIdRef.current = starId

    setSequence(
      StorySequence.createFromContent(
        textsBlocksDto.map(TextBlock.create),
        questionsDto.map(QuestionFactory.produce),
      ),
    )
    setAttempt(StoryAttempt.create(storyAttemptDto))
    setUserAnswer(UserAnswer.create())
  }, [
    starId,
    textsBlocksDto,
    questionsDto,
    storyAttemptDto,
    setSequence,
    setAttempt,
    setUserAnswer,
  ])

  // Emptied only when the page closes, so it never blanks while the student sees it and
  // the next lesson does not start from this story.
  useEffect(
    () => () => {
      // Development mounts twice: the story must be loaded again after this cleanup.
      initializedStarIdRef.current = null
      lessonStore.setState(INITIAL_LESSON_STATE)
    },
    [],
  )
}

function useStoryTransition() {
  const [isTransitionVisible, setIsTransitionVisible] = useState(true)

  useEffect(() => {
    const timeout = setTimeout(
      () => setIsTransitionVisible(false),
      TRANSITION_DURATION_IN_MS,
    )

    return () => clearTimeout(timeout)
  }, [])

  return isTransitionVisible
}

type ContinuationParams = ActionParams & {
  isBusyRef: RefObject<boolean>
  completeStory: () => Promise<void>
}

function useStoryContinuation({
  starId,
  lessonService,
  queue,
  isBusyRef,
  completeStory,
}: ContinuationParams) {
  const { getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { setAttempt } = getAttemptSlice()
  const { setUserAnswer } = getUserAnswerSlice()
  const { runViewTransition } = useStoryViewTransition()

  function advanceReading(sequence: StorySequence, attempt: StoryAttempt) {
    const position = attempt.continuationPosition.increment()
    const nextAttempt = StoryAttempt.create(attempt.dto)
    nextAttempt.advance(position, sequence)
    const { userAnswer } = lessonStore.getState()
    if (changesHighlight(sequence, attempt, nextAttempt, userAnswer)) {
      // The browser applies the step a frame later: a second press must not repeat it.
      isBusyRef.current = true
      runViewTransition(() => {
        try {
          setAttempt(nextAttempt)
        } finally {
          isBusyRef.current = false
        }
      })
    } else {
      setAttempt(nextAttempt)
    }
    queue.enqueueWrite(() =>
      lessonService.advanceStoryAttempt(Id.create(starId), position),
    )

    return position.isEqualTo(sequence.blocksCount).isTrue
  }

  async function handleContinue() {
    const { sequence, attempt, userAnswer } = lessonStore.getState()
    if (!sequence || !attempt || isBusyRef.current) return

    const currentItem = getCurrentStoryItem(sequence, attempt, userAnswer)

    if (currentItem?.isQuestion.isTrue) {
      if (!isAnswerApproved(userAnswer)) return

      setUserAnswer(UserAnswer.create())
      const position = attempt.continuationPosition
      if (position.isDifferentFrom(sequence.blocksCount).isTrue) return
    } else if (currentItem && !advanceReading(sequence, attempt)) {
      return
    }

    await completeStory()
  }

  return handleContinue
}

type StoryActionsParams = QueueParams & Pick<Params, 'setCookieAndRedirect'>

/** Every change the student makes to the attempt, over the same write queue. */
function useStoryActions({
  starId,
  lessonService,
  toast,
  setCookieAndRedirect,
}: StoryActionsParams) {
  // Shared by the actions that cannot overlap: continuing, completing and restarting.
  const isBusyRef = useRef(false)
  const queue = useStoryAttemptQueue({ starId, lessonService, toast })
  const actionParams = { starId, lessonService, queue }
  const completion = useStoryCompletion({
    ...actionParams,
    isBusyRef,
    setCookieAndRedirect,
  })
  const restart = useStoryRestart({ ...actionParams, isBusyRef })
  const handleContinue = useStoryContinuation({
    ...actionParams,
    isBusyRef,
    completeStory: completion.completeStory,
  })
  const answer = useStoryAnswer(actionParams)

  return {
    isCompleting: completion.isCompleting,
    isRestarting: restart.isRestarting,
    handleContinue,
    handleVerify: answer.handleVerify,
    handleRetry: answer.handleRetry,
    handleRestart: restart.handleRestart,
    handleAttemptConflict: queue.reloadAttempt,
  }
}

export function useLessonPage(params: Params) {
  const { storageService, textsBlocksDto, goTo } = params
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice, resetStore } =
    useLessonStore()
  const { sequence } = getSequenceSlice()
  const { attempt } = getAttemptSlice()
  const { userAnswer } = getUserAnswerSlice()
  const { audioFiles } = useStoryAudioFiles({
    storageService,
    textBlocksDto: textsBlocksDto,
  })
  const actions = useStoryActions(params)
  const isTransitionVisible = useStoryTransition()
  useStoryLoading(params)

  function handleLeave() {
    resetStore()
    goTo(ROUTES.space)
  }

  const currentItem =
    sequence && attempt ? getCurrentStoryItem(sequence, attempt, userAnswer) : null

  return {
    ...actions,
    currentItem,
    audioFiles,
    highlight: getHighlight(sequence, attempt, currentItem),
    feedbackMessage: getFeedbackMessage(userAnswer),
    feedbackDetail: getFeedbackDetail(currentItem?.question, userAnswer),
    isTransitionVisible,
    isEnergyDialogOpen: attempt?.hasEnergy.isFalse ?? false,
    handleLeave,
  }
}
