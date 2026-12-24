import {
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
  CheckboxQuestionsFaker,
  DragAndDropListQuestionsFaker,
  DragAndDropQuestionsFaker,
  OpenQuestionsFaker,
  SelectionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { useStoryQuestion } from '../useStoryQuestion'

jest.mock('../../QuizStage/BlockQuestion', () => ({
  BlockQuestion: 'block-widget',
}))
jest.mock('../../QuizStage/SelectionQuestion', () => ({
  SelectionQuestion: 'selection-widget',
}))
jest.mock('../../QuizStage/CheckboxQuestion', () => ({
  CheckboxQuestion: 'checkbox-widget',
}))
jest.mock('../../QuizStage/OpenQuestion', () => ({
  OpenQuestion: 'open-widget',
}))
jest.mock('../../QuizStage/DragAndDropQuestion', () => ({
  DragAndDropQuestion: 'drag-and-drop-widget',
}))
jest.mock('../../QuizStage/DragAndDropListQuestion', () => ({
  DragAndDropListQuestion: 'drag-and-drop-list-widget',
}))

describe('useStoryQuestion', () => {
  it.each([
    ['selection-widget', () => SelectionQuestionsFaker.fake()],
    ['checkbox-widget', () => CheckboxQuestionsFaker.fake()],
    ['open-widget', () => OpenQuestionsFaker.fake()],
    [
      'drag-and-drop-widget',
      () => DragAndDropQuestionsFaker.fake({ picture: 'panda.png' }),
    ],
    ['drag-and-drop-list-widget', () => DragAndDropListQuestionsFaker.fake()],
    ['block-widget', () => BlockAssemblyQuestionsFaker.fake()],
    ['block-widget', () => BlockExecutionQuestionsFaker.fake()],
  ])('should choose the %s', (widget, fakeQuestion) => {
    expect(useStoryQuestion({ question: fakeQuestion() }).Widget).toBe(widget)
  })

  it('should give the code of the question only when there is one', () => {
    const withCode = SelectionQuestionsFaker.fake({ code: 'escreva(1)' })
    const withoutCode = SelectionQuestionsFaker.fake({ code: undefined })

    expect(useStoryQuestion({ question: withCode }).code).toBe('escreva(1)')
    expect(useStoryQuestion({ question: withoutCode }).code).toBeNull()
  })
})
