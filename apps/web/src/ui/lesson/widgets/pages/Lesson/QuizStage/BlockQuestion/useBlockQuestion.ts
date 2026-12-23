import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'

import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import { UserAnswer } from '@stardust/core/global/structures'
import type { LspProvider } from '@stardust/core/global/interfaces'
import type {
  BlockAssemblyQuestion,
  BlockExecutionQuestion,
} from '@stardust/core/lesson/entities'
import {
  BLOCK_PROGRAM_MAX_STEPS,
  BlockAssembly,
  BlockProgram,
} from '@stardust/core/lesson/structures'

const DRAFT_DELAY_IN_MS = 1000

type BlockQuestionStatus =
  | 'idle'
  | 'running'
  | 'verifying'
  | 'loose'
  | 'technical'
  | 'save'
  | 'waiting'
  | 'approved'
  | 'rejected'

type Phase = 'idle' | 'running' | 'verifying' | 'loose' | 'technical'

type SceneState = 'ready' | 'reacting' | 'failed'

export type Params = {
  question: BlockAssemblyQuestion | BlockExecutionQuestion
  position: number
  starId: string
  draft: BlockAssembly | null
  userAnswer: UserAnswer
  lspProvider: LspProvider
  saveBlockDraft: (assembly: BlockAssemblyDto) => Promise<'saved' | 'conflict'>
  setUserAnswer: (answer: UserAnswer) => void
  onVerify: () => void
  onAttemptConflict: () => Promise<void>
}

const NO_OUTPUTS: string[] = []

type ProgramResult = {
  outputs: string[]
  errorMessage: string | null
  errorBlockId: string | null
}

/** Runs the program of the assembly and names the block where it fails. */
async function runProgram(
  assembly: BlockAssembly,
  inputs: string[],
  lspProvider: LspProvider,
): Promise<ProgramResult> {
  const program = BlockProgram.create(assembly)
  // The interpreter never leaves the queue of promises: a turn of its own lets the screen
  // show the locked activity before a long program holds it.
  await new Promise((resolve) => setTimeout(resolve))
  const response = await lspProvider.run(program.code, {
    inputs,
    maxSteps: BLOCK_PROGRAM_MAX_STEPS,
  })
  const { outputs } = response

  if (!response.isFailure) return { outputs, errorMessage: null, errorBlockId: null }

  const blockId = program.getBlockIdAtLine(response.errorLine)
  const label = blockId ? `${program.getBlockLabel(blockId)}: ` : ''

  return {
    outputs,
    errorMessage: `${label}${response.errorMessage}`,
    errorBlockId: blockId,
  }
}

function generateCode(assembly: BlockAssembly) {
  try {
    return BlockProgram.create(assembly).code
  } catch {
    return ''
  }
}

function useIsMounted() {
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  return isMountedRef
}

type DraftParams = Pick<Params, 'saveBlockDraft' | 'onAttemptConflict'> & {
  isApprovedRef: RefObject<boolean>
}

/**
 * Saves the assembly a second after the last change and when the question closes. The
 * writes are sent one at a time, so an older one never lands after a newer one.
 */
function useBlockDraft(params: DraftParams) {
  const [hasSaveFailed, setHasSaveFailed] = useState(false)
  const paramsRef = useRef(params)
  paramsRef.current = params
  const pendingRef = useRef<BlockAssemblyDto | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chainRef = useRef<Promise<void>>(Promise.resolve())
  const isMountedRef = useIsMounted()

  async function send() {
    const assembly = pendingRef.current
    if (!assembly) return
    pendingRef.current = null

    try {
      const result = await paramsRef.current.saveBlockDraft(assembly)
      const { isApprovedRef, onAttemptConflict } = paramsRef.current
      const isStale = result === 'conflict' && !isApprovedRef.current
      if (isStale && isMountedRef.current) await onAttemptConflict()
      setHasSaveFailed(false)
    } catch {
      pendingRef.current ??= assembly
      setHasSaveFailed(true)
    }
  }

  function cancelTimer() {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }

  function flush() {
    cancelTimer()
    chainRef.current = chainRef.current.then(send)
  }

  function schedule(assembly: BlockAssemblyDto) {
    pendingRef.current = assembly
    cancelTimer()
    timerRef.current = setTimeout(flush, DRAFT_DELAY_IN_MS)
  }

  /** An approved answer replaces the draft. */
  function discard() {
    cancelTimer()
    pendingRef.current = null
    setHasSaveFailed(false)
  }

  useEffect(() => () => flush(), [])

  return { hasSaveFailed, schedule, discard, retry: flush }
}

/** What the last run showed, and the run of the scene that reacts to it. */
function useProgramRun() {
  const [output, setOutput] = useState<{
    lines: string[]
    errorMessage: string | null
  }>({ lines: NO_OUTPUTS, errorMessage: null })
  const [errorBlockId, setErrorBlockId] = useState<string | null>(null)
  const [sceneRunId, setSceneRunId] = useState(0)
  const [sceneOutputs, setSceneOutputs] = useState<string[]>(NO_OUTPUTS)

  function clear() {
    setOutput({ lines: NO_OUTPUTS, errorMessage: null })
    setErrorBlockId(null)
    setSceneOutputs(NO_OUTPUTS)
  }

  function start() {
    clear()
    setSceneRunId((current) => current + 1)
  }

  function show({ outputs, errorMessage, errorBlockId }: ProgramResult) {
    setOutput({ lines: outputs, errorMessage })
    setErrorBlockId(errorBlockId)
    setSceneOutputs(outputs)
  }

  return {
    output,
    errorBlockId,
    sceneRunId,
    sceneOutputs,
    clear,
    start,
    show,
    clearError: () => setErrorBlockId(null),
  }
}

type ExecutionParams = Pick<
  Params,
  'question' | 'lspProvider' | 'setUserAnswer' | 'onVerify'
> & {
  assembly: BlockAssembly
  run: ReturnType<typeof useProgramRun>
  onApproval: () => void
}

/** Judges the assembly and hands the answer over to the quiz. */
async function judge(
  params: ExecutionParams,
  execute: () => ReturnType<typeof runProgram>,
  isMountedRef: RefObject<boolean>,
) {
  const { question, assembly } = params

  function submit(value: unknown) {
    const answer = UserAnswer.create(value)
    if (question.verifyUserAnswer(answer).isTrue) params.onApproval()

    params.setUserAnswer(answer)
    params.onVerify()
  }

  if (question.type === 'block-assembly') {
    // The program must be writable for the answer to be worth judging.
    BlockProgram.create(assembly)
    submit({ assembly: assembly.dto })
    return
  }

  const { outputs, errorMessage } = await execute()
  if (!isMountedRef.current) return

  submit({ assembly: assembly.dto, outputs, hasProgramError: errorMessage !== null })
}

/** Running and verifying, one at a time. */
function useExecution(params: ExecutionParams) {
  const { question, assembly, lspProvider, run } = params
  const [phase, setPhase] = useState<Phase>('idle')
  const [technicalAction, setTechnicalAction] = useState<'run' | 'verify'>('run')
  const busyRef = useRef(false)
  const hasCanvasFailedRef = useRef(false)
  const isMountedRef = useIsMounted()

  /** The canvas no longer tells what it shows: nothing is run or judged over it. */
  function failCanvas() {
    hasCanvasFailedRef.current = true
    setTechnicalAction('verify')
    setPhase('technical')
  }

  async function execute() {
    run.start()
    const inputs = 'inputs' in question ? question.inputs : []
    const result = await runProgram(assembly, inputs, lspProvider)
    if (isMountedRef.current) run.show(result)

    return result
  }

  async function perform(action: 'run' | 'verify', task: () => Promise<void>) {
    if (busyRef.current) return
    busyRef.current = true
    setPhase(action === 'run' ? 'running' : 'verifying')

    try {
      if (hasCanvasFailedRef.current) throw new Error('canvas failure')

      await task()
      setPhase('idle')
    } catch {
      setTechnicalAction(action)
      setPhase('technical')
    }

    busyRef.current = false
  }

  return {
    phase,
    technicalAction,
    busyRef,
    setPhase,
    failCanvas,
    recoverCanvas: () => {
      hasCanvasFailedRef.current = false
    },
    run: () =>
      perform('run', async () => {
        await execute()
      }),
    verify: () => perform('verify', () => judge(params, execute, isMountedRef)),
  }
}

type StatusParams = {
  userAnswer: UserAnswer
  phase: Phase
  isWaitingScene: boolean
  hasSaveFailed: boolean
}

function getVerdict(userAnswer: UserAnswer) {
  if (userAnswer.isVerified.isFalse) return null

  return userAnswer.isCorrect.isTrue ? 'approved' : 'rejected'
}

/**
 * What the header says, which is not what locks the activity: the news of the last action
 * comes before the verdict of the answer.
 */
function getStatus({
  userAnswer,
  phase,
  isWaitingScene,
  hasSaveFailed,
}: StatusParams): BlockQuestionStatus {
  if (phase !== 'idle' && phase !== 'running') return phase
  if (hasSaveFailed) return 'save'

  const verdict = getVerdict(userAnswer)
  if (verdict) return verdict
  if (phase === 'running') return 'running'

  return isWaitingScene ? 'waiting' : 'idle'
}

type ControlsParams = {
  userAnswer: UserAnswer
  phase: Phase
  isEmpty: boolean
  sceneState: SceneState
}

function getControls({ userAnswer, phase, isEmpty, sceneState }: ControlsParams) {
  const verdict = getVerdict(userAnswer)
  const isRunning = phase === 'running' || phase === 'verifying'
  const isBusy = isRunning || sceneState === 'reacting'
  const isApproved = verdict === 'approved'

  return {
    isRunning,
    isApproved,
    isLocked: isBusy || isApproved,
    canRun: !isBusy && !isEmpty,
    canVerify: !isBusy && !isEmpty && !verdict && sceneState !== 'failed',
    canRestore: !isBusy && !isApproved,
  }
}

function useBlockAssembly(initialAssembly: BlockAssembly, saved: BlockAssembly | null) {
  const [assembly, setAssembly] = useState(() => saved ?? initialAssembly)
  const code = useMemo(() => generateCode(assembly), [assembly])

  return {
    assembly,
    setAssembly,
    code,
    isEmpty: assembly.isEmpty.isTrue,
    hasChanges: initialAssembly.isEquivalentTo(assembly).isFalse,
  }
}

type EditingParams = {
  setAssembly: (assembly: BlockAssembly) => void
  execution: ReturnType<typeof useExecution>
  run: ReturnType<typeof useProgramRun>
  draft: ReturnType<typeof useBlockDraft>
  isApprovedRef: RefObject<boolean>
}

/** A change of the student: it leaves the last warnings and goes to the draft. */
function createEditing({
  setAssembly,
  execution,
  run,
  draft,
  isApprovedRef,
}: EditingParams) {
  function changeAssembly(nextAssembly: BlockAssembly) {
    execution.recoverCanvas()
    setAssembly(nextAssembly)
    execution.setPhase('idle')
    run.clearError()
    draft.schedule(nextAssembly.dto)
  }

  function handleAssemblyChange(dto: BlockAssemblyDto) {
    if (execution.busyRef.current || isApprovedRef.current) return

    let nextAssembly: BlockAssembly

    try {
      nextAssembly = BlockAssembly.create(dto)
    } catch {
      // A state the domain refuses is not kept: the last valid assembly stands.
      return
    }

    changeAssembly(nextAssembly)
  }

  return { changeAssembly, handleAssemblyChange }
}

/** The draft, the run and the verification of one question, over its assembly. */
function useBlockActivity(params: Params, assembly: BlockAssembly) {
  const { userAnswer } = params
  const isApprovedRef = useRef(false)
  isApprovedRef.current = userAnswer.isVerified.isTrue && userAnswer.isCorrect.isTrue
  const draft = useBlockDraft({ ...params, isApprovedRef })
  const run = useProgramRun()
  const onApproval = () => {
    isApprovedRef.current = true
    draft.discard()
  }
  const execution = useExecution({ ...params, assembly, run, onApproval })

  return { draft, run, execution, isApprovedRef }
}

/** What the header shows and which of its actions are available. */
function useBlockStatus(
  params: Params,
  activity: ReturnType<typeof useBlockActivity>,
  isEmpty: boolean,
) {
  const [sceneState, setSceneState] = useState<SceneState>('ready')
  const { phase } = activity.execution
  const { userAnswer } = params
  const scene = params.question.type === 'block-execution' ? sceneState : 'ready'
  const status = getStatus({
    userAnswer,
    // The blocks stay locked, and said so, while the scene still reacts to the run.
    phase: phase === 'idle' && scene === 'reacting' ? 'running' : phase,
    isWaitingScene: scene === 'failed',
    hasSaveFailed: activity.draft.hasSaveFailed,
  })

  return {
    status,
    controls: getControls({ userAnswer, phase, isEmpty, sceneState: scene }),
    setSceneState,
  }
}

export function useBlockQuestion(params: Params) {
  const initialAssembly = params.question.activity.initialAssembly
  const content = useBlockAssembly(initialAssembly, params.draft)
  const { assembly, hasChanges } = content
  const activity = useBlockActivity(params, assembly)
  const { draft, run, execution } = activity
  const { status, controls, setSceneState } = useBlockStatus(
    params,
    activity,
    content.isEmpty,
  )
  const editing = createEditing({ ...activity, setAssembly: content.setAssembly })

  function handleRestoreConfirm() {
    if (!controls.canRestore) return

    run.clear()
    editing.changeAssembly(initialAssembly)
  }

  function handleRestore() {
    if (!hasChanges) handleRestoreConfirm()
  }

  async function handleRun() {
    if (controls.canRun) await execution.run()
  }

  async function handleVerify() {
    if (!controls.canVerify) return
    if (assembly.hasLooseBlocks.isTrue) return execution.setPhase('loose')

    await execution.verify()
  }

  return {
    assembly,
    code: content.code,
    status,
    technicalAction: execution.technicalAction,
    output: run.output,
    errorBlockId: run.errorBlockId,
    ...controls,
    hasChanges,
    sceneRunId: run.sceneRunId,
    sceneOutputs: run.sceneOutputs,
    handleAssemblyChange: editing.handleAssemblyChange,
    handleRun,
    handleVerify,
    handleRestore,
    handleRestoreConfirm,
    handleSaveRetry: draft.retry,
    handleSceneStateChange: setSceneState,
    handleCanvasFailure: execution.failCanvas,
  }
}
