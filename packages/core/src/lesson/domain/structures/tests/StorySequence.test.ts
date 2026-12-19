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
    expect(
      sequence.items.some((item) => sequence.getHighlightedItem(item.position) !== null),
    ).toBe(false)
  })

  it('should keep the order and content of the given items', () => {
    const sequence = StorySequence.create([
      StorySequenceItem.create({
        position: Integer.create(0),
        content: textBlocks[0],
      }),
      StorySequenceItem.create({ position: Integer.create(1), content: questions[0] }),
      StorySequenceItem.create({ position: Integer.create(2), content: textBlocks[1] }),
    ])

    expect(sequence.isQuestionAt(Integer.create(0)).isFalse).toBe(true)
    expect(sequence.isQuestionAt(Integer.create(1)).isTrue).toBe(true)
    expect(sequence.isQuestionAt(Integer.create(2)).isFalse).toBe(true)
    expect(sequence.getHighlightedItem(Integer.create(0))).toBeNull()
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

  const text = () => TextBlocksFaker.fake({ type: 'default' })
  const lottie = (highlightedBlocksCount: number) =>
    TextBlocksFaker.fake({
      type: 'lottie',
      lottie: { fileName: 'scene.json', highlightedBlocksCount },
    })

  const highlightedPositions = (sequence: StorySequence, length: number) =>
    Array.from({ length }, (_, position) => {
      const item = sequence.getHighlightedItem(Integer.create(position))
      return item ? item.position.value : null
    })

  it('should highlight the lottie only within its count', () => {
    const sequence = StorySequence.createFromContent(
      [text(), text(), text(), text(), lottie(2), text(), text(), text()],
      [],
    )

    expect(highlightedPositions(sequence, 8)).toEqual([
      null,
      null,
      null,
      null,
      4,
      4,
      4,
      null,
    ])
  })

  it('should highlight a lottie with count zero only while it is the current block', () => {
    const sequence = StorySequence.createFromContent([lottie(0), text()], [])

    expect(highlightedPositions(sequence, 2)).toEqual([0, null])
  })

  it('should end the highlight at a question', () => {
    const contents = [lottie(5), text(), questions[0], text()]
    const sequence = StorySequence.create(
      contents.map((content, index) =>
        StorySequenceItem.create({ position: Integer.create(index), content }),
      ),
    )

    expect(highlightedPositions(sequence, 4)).toEqual([0, 0, null, null])
  })

  it('should replace a lottie with the next one and never bring the first back', () => {
    const sequence = StorySequence.createFromContent(
      [lottie(5), text(), lottie(0), text()],
      [],
    )

    expect(highlightedPositions(sequence, 4)).toEqual([0, 0, 2, null])
  })

  it('should tolerate a count and a position past the end of the story', () => {
    const sequence = StorySequence.createFromContent([text(), lottie(10)], [])

    expect(highlightedPositions(sequence, 4)).toEqual([null, 1, null, null])
  })
})
