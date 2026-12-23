import { ValidationError } from '#global/domain/errors/ValidationError'
import { UserAnswer } from '#global/domain/structures/UserAnswer'

import { QuestionFactory } from '../../factories/QuestionFactory'
import { BlockExecutionQuestion } from '../BlockExecutionQuestion'
import type { BlockExecutionQuestionDto } from '../dtos'
import { BlockAssembliesFaker } from '../fakers/BlockAssembliesFaker'
import { BlockExecutionQuestionsFaker } from '../fakers/BlockExecutionQuestionsFaker'

const assembly = BlockAssembliesFaker.fakeDto()
const scene = {
  kind: 'lottie' as const,
  file: 'ship.json',
  description: 'Nave',
  reactions: [{ when: 'any-output' as const, segment: [0, 1] as [number, number] }],
}
const makeQuestion = () =>
  BlockExecutionQuestionsFaker.fake({ acceptedOutputs: [['45'], ['a', 'b']] })
const answer = (value: object) =>
  UserAnswer.create({ assembly, outputs: ['45'], hasProgramError: false, ...value })

describe('BlockExecutionQuestion Entity', () => {
  it('should keep the data it was created with', () => {
    const dto = BlockExecutionQuestionsFaker.fakeDto({ scene, inputs: ['Ana'] })

    const question = BlockExecutionQuestion.create(dto)

    expect(question.dto).toEqual(dto)
    expect(question.type).toBe('block-execution')
    expect(question.inputs).toEqual(['Ana'])
    expect(question.scene?.dto).toEqual(scene)
    expect(QuestionFactory.produce(dto).dto).toEqual(dto)
  })

  it.each([[['45']], [['a', 'b']]])(
    'should approve the accepted outputs %j',
    (outputs) => {
      const question = makeQuestion()

      expect(question.verifyUserAnswer(answer({ outputs })).isTrue).toBe(true)
      expect(question.getFeedbackFor(answer({ outputs }))).toBe(
        question.feedback.approved,
      )
      expect(question.scene).toBeNull()
    },
  )

  it.each<[string, object]>([
    ['other outputs', { outputs: ['46'] }],
    ['outputs in another order', { outputs: ['b', 'a'] }],
    ['no outputs', { outputs: undefined }],
    ['no assembly', { assembly: undefined }],
    ['no program error flag', { hasProgramError: undefined }],
    [
      'loose blocks',
      {
        assembly: {
          stacks: [
            ...assembly.stacks,
            [{ id: 'l', type: 'number', fields: { value: 1 } }],
          ],
        },
      },
    ],
    ['blocks outside the bank', { assembly: { stacks: [[{ id: 'w', type: 'while' }]] } }],
  ])('should reject an answer with %s', (_, value) => {
    const question = makeQuestion()

    expect(question.verifyUserAnswer(answer(value)).isFalse).toBe(true)
    expect(question.getFeedbackFor(answer(value))).toBe(question.feedback.incorrect)
  })

  it('should explain a program error', () => {
    const question = makeQuestion()
    const failed = answer({ hasProgramError: true })

    expect(question.verifyUserAnswer(failed).isFalse).toBe(true)
    expect(question.getFeedbackFor(failed)).toBe(question.feedback.programError)
    expect(question.getFeedbackFor(UserAnswer.create(null))).toBe(
      question.feedback.incorrect,
    )
  })

  it.each<[string, Partial<BlockExecutionQuestionDto>]>([
    ['there is no accepted output', { acceptedOutputs: [] }],
    ['the accepted outputs are not lists of texts', { acceptedOutputs: [[1]] as never }],
    ['the inputs are not texts', { inputs: [1] as never }],
    [
      'the program error feedback is missing',
      { feedback: { approved: 'a', incorrect: 'b' } as never },
    ],
    ['there is no feedback', { feedback: undefined }],
    [
      'the initial assembly is over a limit',
      { activity: { allowedBlocks: [{ type: 'number' }], initialAssembly: assembly } },
    ],
    [
      'the reaction does not match the scene kind',
      { scene: { ...scene, reactions: [{ when: 'any-output', image: 'a.png' }] } },
    ],
  ])('should reject the question when %s', (_, overrides) => {
    expect(() => BlockExecutionQuestionsFaker.fake(overrides)).toThrow(ValidationError)
  })
})
