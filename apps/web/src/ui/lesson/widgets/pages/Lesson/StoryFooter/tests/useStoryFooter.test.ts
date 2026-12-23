import { fireEvent, renderHook } from '@testing-library/react'

import { Integer, UserAnswer } from '@stardust/core/global/structures'
import {
  BlockAssemblyQuestionsFaker,
  CheckboxQuestionsFaker,
  SelectionQuestionsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'
import { StorySequenceItem } from '@stardust/core/lesson/structures'

import { useStoryFooter } from '../useStoryFooter'

const position = Integer.create(0)
const textItem = StorySequenceItem.create({ position, content: TextBlocksFaker.fake() })
const selectionItem = StorySequenceItem.create({
  position,
  content: SelectionQuestionsFaker.fake(),
})
const checkboxItem = StorySequenceItem.create({
  position,
  content: CheckboxQuestionsFaker.fake(),
})

const blockItem = StorySequenceItem.create({
  position,
  content: BlockAssemblyQuestionsFaker.fake(),
})

const answered = () => UserAnswer.create('A')
const verified = (isCorrect: boolean) => {
  const userAnswer = answered().becomeVerified()
  return isCorrect ? userAnswer.becomeCorrect() : userAnswer.becomeIncorrect()
}

describe('useStoryFooter', () => {
  let onContinue: jest.Mock
  let onVerify: jest.Mock
  let onRetry: jest.Mock
  let playAudio: jest.Mock

  function Hook(
    currentItem: StorySequenceItem | null,
    userAnswer = UserAnswer.create(),
    isBusy = false,
  ) {
    const params = {
      currentItem,
      userAnswer,
      isBusy,
      onContinue,
      onVerify,
      onRetry,
      playAudio,
    }

    return renderHook(() => useStoryFooter(params))
  }

  beforeEach(() => {
    onContinue = jest.fn()
    onVerify = jest.fn()
    onRetry = jest.fn()
    playAudio = jest.fn()
    document.body.innerHTML = ''
  })

  it.each([
    ['a text block', textItem, UserAnswer.create(), 'continue'],
    ['the end of the story', null, UserAnswer.create(), 'continue'],
    ['a question without answer', selectionItem, UserAnswer.create(), 'disabled'],
    ['an unverified answer', selectionItem, answered(), 'check'],
    ['a correct answer', selectionItem, verified(true), 'success'],
    ['a wrong selection', selectionItem, verified(false), 'disabled'],
    ['a wrong answer of another type', checkboxItem, verified(false), 'danger'],
  ])('should resolve the state for %s', (_, currentItem, userAnswer, state) => {
    expect(Hook(currentItem, userAnswer).result.current.state).toBe(state)
  })

  it('should run the main action of the current state', () => {
    Hook(textItem).result.current.handleAction()
    Hook(selectionItem, verified(true)).result.current.handleAction()
    Hook(selectionItem, answered()).result.current.handleAction()
    Hook(checkboxItem, verified(false)).result.current.handleAction()
    Hook(selectionItem).result.current.handleAction()

    expect(onContinue).toHaveBeenCalledTimes(2)
    expect(onVerify).toHaveBeenCalledTimes(1)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('should run the main action on Enter', () => {
    Hook(selectionItem, answered())

    fireEvent.keyDown(document.body, { key: 'Enter' })
    fireEvent.keyDown(document.body, { key: 'a' })
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true })

    expect(onVerify).toHaveBeenCalledTimes(1)
  })

  it('should leave Enter to focused controls and dialogs', () => {
    document.body.innerHTML = '<button></button><div role="dialog"><input /></div>'
    Hook(textItem)

    fireEvent.keyDown(document.querySelector('button') as Element, { key: 'Enter' })
    fireEvent.keyDown(document.querySelector('input') as Element, { key: 'Enter' })

    expect(onContinue).not.toHaveBeenCalled()
  })

  it('should verify on Enter while an alternative has focus', () => {
    document.body.innerHTML = '<button role="radio">A</button>'
    const radio = document.querySelector('button') as HTMLButtonElement
    radio.addEventListener('keydown', (event) => event.preventDefault())
    Hook(selectionItem, answered())

    fireEvent.keyDown(radio, { key: 'Enter' })

    expect(onVerify).toHaveBeenCalledTimes(1)
  })

  it('should ignore the action while busy', () => {
    const { result } = Hook(textItem, UserAnswer.create(), true)

    result.current.handleAction()
    fireEvent.keyDown(document.body, { key: 'Enter' })

    expect(onContinue).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'success.wav'],
    [false, 'fail.wav'],
  ])('should sound a verified answer once', (isCorrect, audioFile) => {
    const userAnswer = verified(isCorrect)
    const { rerender } = Hook(checkboxItem, userAnswer)

    rerender()

    expect(playAudio.mock.calls).toEqual([[audioFile]])
  })

  it('should stay silent before the verification', () => {
    Hook(selectionItem, answered())

    expect(playAudio).not.toHaveBeenCalled()
  })

  it.each([
    ['an unverified answer', answered(), 'disabled'],
    ['a correct answer', verified(true), 'success'],
    ['a wrong answer', verified(false), 'danger'],
  ])('should resolve the state of a block question with %s', (_, userAnswer, state) => {
    const { result } = Hook(blockItem, userAnswer)

    expect(result.current.state).toBe(state)
    expect(result.current.isBlockQuestion).toBe(true)
  })

  it.each([
    ['<div data-block-workspace><div tabindex="0"></div></div>', '[tabindex]'],
    ['<div class="blocklyWidgetDiv"><input></div>', 'input'],
    ['<div class="blocklyDropDownDiv"><div tabindex="0"></div></div>', '[tabindex]'],
  ])('should leave Enter to the blocks in %s', (markup, selector) => {
    Hook(blockItem, verified(false))
    document.body.innerHTML = markup

    fireEvent.keyDown(document.body.querySelector(selector) as Element, { key: 'Enter' })

    expect(onRetry).not.toHaveBeenCalled()
  })
})
