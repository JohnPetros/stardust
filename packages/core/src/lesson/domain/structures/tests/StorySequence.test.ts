import { ValidationError } from '#global/domain/errors/ValidationError'
import { Integer } from '#global/domain/structures/Integer'
import { SelectionQuestionsFaker } from '../../entities/fakers/SelectionQuestionsFaker'
import { TextBlocksFaker } from '../../entities/fakers/TextBlocksFaker'
import { StorySequence } from '../StorySequence'
import { StorySequenceItem } from '../StorySequenceItem'

describe('Story Sequence Structure', () => {
  const textBlocks = TextBlocksFaker.fakeMany(3)
  const questions = [SelectionQuestionsFaker.fake(), SelectionQuestionsFaker.fake()]

  it('should put the text blocks before the questions keeping their order', () => {
    const sequence = StorySequence.createFromContent(textBlocks, questions)

    expect(sequence.items.map((item) => item.position.value)).toEqual([0, 1, 2, 3, 4])
    expect(sequence.items.slice(0, 3).map((item) => item.textBlock)).toEqual(textBlocks)
    expect(sequence.items.slice(3).map((item) => item.question)).toEqual(questions)
    expect(sequence.blocksCount.value).toBe(5)
    expect(sequence.questionsCount.value).toBe(2)
    expect(sequence.items.some((item) => item.isHighlighted.isTrue)).toBe(false)
  })

  it('should keep the order and highlight of the given items', () => {
    const sequence = StorySequence.create([
      StorySequenceItem.create({
        position: Integer.create(0),
        content: textBlocks[0],
        isHighlighted: true,
      }),
      StorySequenceItem.create({ position: Integer.create(1), content: questions[0] }),
      StorySequenceItem.create({ position: Integer.create(2), content: textBlocks[1] }),
    ])

    expect(sequence.isQuestionAt(Integer.create(0)).isFalse).toBe(true)
    expect(sequence.isQuestionAt(Integer.create(1)).isTrue).toBe(true)
    expect(sequence.isQuestionAt(Integer.create(2)).isFalse).toBe(true)
    expect(sequence.getItem(Integer.create(0)).isHighlighted.isTrue).toBe(true)
    expect(sequence.getItem(Integer.create(0)).question).toBeNull()
    expect(sequence.getItem(Integer.create(1)).textBlock).toBeNull()
    expect(sequence.getItem(Integer.create(2)).textBlock).toBe(textBlocks[1])
  })

  it('should reject a position outside the sequence', () => {
    const sequence = StorySequence.createFromContent(textBlocks, questions)

    expect(() => sequence.getItem(Integer.create(5))).toThrow(ValidationError)
    expect(sequence.isQuestionAt(Integer.create(5)).isFalse).toBe(true)
  })

  it('should reject items whose positions are not continuous from zero', () => {
    const item = StorySequenceItem.create({
      position: Integer.create(1),
      content: textBlocks[0],
    })

    expect(() => StorySequence.create([item])).toThrow(ValidationError)
  })
})
