import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import { ValidationError } from '#global/domain/errors/ValidationError'
import { UserAnswer } from '#global/domain/structures/UserAnswer'

import { QuestionFactory } from '../../factories/QuestionFactory'
import { BlockAssemblyQuestion } from '../BlockAssemblyQuestion'
import type { BlockAssemblyQuestionDto } from '../dtos'
import { BlockAssembliesFaker } from '../fakers/BlockAssembliesFaker'
import { BlockAssemblyQuestionsFaker } from '../fakers/BlockAssemblyQuestionsFaker'

const first = BlockAssembliesFaker.fakeDto()
const second: BlockAssemblyDto = {
  stacks: [
    [
      {
        id: 's',
        type: 'show-value',
        inputs: { value: { id: 'n', type: 'number', fields: { value: 10 } } },
      },
    ],
  ],
}
const scene = {
  kind: 'image' as const,
  file: 'ship.png',
  description: 'Nave',
  reactions: [],
}
const makeQuestion = () =>
  BlockAssemblyQuestionsFaker.fake({ acceptedAssemblies: [first, second] })
const answer = (assembly: BlockAssemblyDto) => UserAnswer.create({ assembly })
const overLimit = {
  allowedBlocks: [{ type: 'number', maxCount: 1 }],
  initialAssembly: { stacks: [] },
}

describe('BlockAssemblyQuestion Entity', () => {
  it('should keep the data it was created with', () => {
    const dto = BlockAssemblyQuestionsFaker.fakeDto({ scene })

    const question = BlockAssemblyQuestion.create(dto)

    expect(question.dto).toEqual(dto)
    expect(question.type).toBe('block-assembly')
    expect(question.scene?.dto).toEqual(scene)
    expect(question.feedback).toEqual(dto.feedback)
    expect(QuestionFactory.produce(dto).dto).toEqual(dto)
  })

  it('should have no scene when the data has none', () => {
    expect(makeQuestion().scene).toBeNull()
  })

  it.each([first, second])(
    'should approve an assembly equivalent to a solution',
    (assembly) => {
      const question = makeQuestion()

      expect(question.verifyUserAnswer(answer(assembly)).isTrue).toBe(true)
      expect(question.getFeedbackFor(answer(assembly))).toBe(question.feedback.approved)
    },
  )

  it.each<[string, unknown]>([
    ['there is no value', null],
    ['there is no assembly', {}],
    ['it is another assembly', { assembly: { stacks: [[{ id: 'w', type: 'while' }]] } }],
    [
      'it has loose blocks',
      {
        assembly: {
          stacks: [
            ...first.stacks,
            ...second.stacks.map(() => [
              { id: 'l', type: 'number', fields: { value: 1 } },
            ]),
          ],
        },
      },
    ],
  ])('should reject the answer when %s', (_, value) => {
    const question = makeQuestion()
    const userAnswer = UserAnswer.create(value)

    expect(question.verifyUserAnswer(userAnswer).isFalse).toBe(true)
    expect(question.getFeedbackFor(userAnswer)).toBe(question.feedback.incorrect)
  })

  it.each<[string, Partial<BlockAssemblyQuestionDto>]>([
    ['there is no accepted assembly', { acceptedAssemblies: [] }],
    [
      'a solution is outside the bank',
      { acceptedAssemblies: [{ stacks: [[{ id: 'w', type: 'while' }]] }] },
    ],
    [
      'a solution is over a limit',
      {
        activity: overLimit,
        acceptedAssemblies: [
          {
            stacks: [
              [{ id: 'a', type: 'number', fields: { value: 1 } }],
              [{ id: 'b', type: 'number', fields: { value: 2 } }],
            ],
          },
        ],
      },
    ],
    [
      'the initial assembly is outside the bank',
      { activity: { allowedBlocks: [{ type: 'number' }], initialAssembly: first } },
    ],
    ['the approved feedback is empty', { feedback: { approved: ' ', incorrect: 'b' } }],
    ['the incorrect feedback is missing', { feedback: { approved: 'a' } as never }],
    ['there is no feedback', { feedback: undefined }],
    [
      'the scene has reactions',
      { scene: { ...scene, reactions: [{ when: 'any-output', image: 'a.png' }] } },
    ],
    [
      'the reaction does not match the scene kind',
      { scene: { ...scene, reactions: [{ when: 'any-output', segment: [0, 1] }] } },
    ],
  ])('should reject the question when %s', (_, overrides) => {
    expect(() => BlockAssemblyQuestionsFaker.fake(overrides)).toThrow(ValidationError)
  })
})
