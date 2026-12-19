import { render, screen } from '@testing-library/react'
import { createRef, type ComponentProps } from 'react'

import { UserAnswer } from '@stardust/core/global/structures'
import { SelectionQuestionsFaker } from '@stardust/core/lesson/entities/fakers'
import { TextBlock } from '@stardust/core/lesson/structures'

import { StoryHistoryView } from '../StoryHistoryView'

jest.mock('../../StoryBlock', () => ({
  StoryBlock: (props: { textBlock: { content: string }; audioFile?: string }) => (
    <div data-testid='story-block'>
      {props.textBlock.content} {props.audioFile}
    </div>
  ),
}))

jest.mock('../../StoryLottie', () => ({
  StoryLottie: (props: { textBlock: { content: string }; isHighlighted?: boolean }) => (
    <div data-testid='story-lottie' data-highlighted={Boolean(props.isHighlighted)}>
      {props.textBlock.content}
    </div>
  ),
}))

jest.mock('../StudentAnswer', () => ({
  StudentAnswer: ({ answer }: { answer: { value: string } }) => (
    <div data-testid='student-answer'>{answer.value}</div>
  ),
}))

type Props = ComponentProps<typeof StoryHistoryView>

const textBlock = TextBlock.create({
  type: 'default',
  content: 'A nave decolou.',
  audio: { fileName: 'bloco.mp3', voice: 'panda', status: 'done' },
})
const entries: Props['entries'] = [
  { position: 0, textBlock, question: null, answer: null, isCurrent: false },
  {
    position: 1,
    textBlock: null,
    question: SelectionQuestionsFaker.fake(),
    answer: UserAnswer.create('A'),
    isCurrent: false,
  },
]

describe('StoryHistoryView', () => {
  const View = (props: Partial<Props> = {}) =>
    render(
      <StoryHistoryView
        hasHeading
        starName='Tipo número'
        starNumber={4}
        entries={entries}
        audioFiles={{ 'bloco.mp3': true }}
        student={null}
        endRef={{ current: null }}
        topRef={{ current: null }}
        isScrolled={false}
        {...props}
      />,
    )

  it('should name the story after the star', () => {
    View()

    expect(
      screen.getByRole('heading', { name: 'Estrela 4: Tipo número' }),
    ).toBeInTheDocument()
  })

  it('should show the passed blocks and the approved answers in order', () => {
    View()

    const block = screen.getByTestId('story-block')
    const answer = screen.getByTestId('student-answer')

    expect(block).toHaveTextContent('A nave decolou. bloco.mp3')
    expect(answer).toHaveTextContent('A')
    expect(block.compareDocumentPosition(answer)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('should not offer an audio file that is not available', () => {
    View({ audioFiles: {} })

    expect(screen.getByTestId('story-block')).not.toHaveTextContent('bloco.mp3')
  })

  it('should show a passed Lottie in its own position, without a balloon', () => {
    const lottie = TextBlock.create({
      type: 'lottie',
      content: 'O foguete sobe.',
      lottie: { fileName: 'hangar.json', highlightedBlocksCount: 0 },
    })
    View({
      entries: [
        entries[0],
        {
          position: 1,
          textBlock: lottie,
          question: null,
          answer: null,
          isCurrent: false,
        },
        { ...entries[1], position: 2 },
      ],
    })

    const block = screen.getByTestId('story-block')
    const visual = screen.getByTestId('story-lottie')

    expect(screen.getAllByTestId('story-block')).toHaveLength(1)
    expect(visual).toHaveTextContent('O foguete sobe.')
    expect(visual).toHaveAttribute('data-highlighted', 'false')
    expect(block.compareDocumentPosition(visual)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(visual.compareDocumentPosition(screen.getByTestId('student-answer'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  describe('title fade', () => {
    const currentEntries: Props['entries'] = [
      { position: 0, textBlock, question: null, answer: null, isCurrent: true },
    ]

    it('should fade the blocks under the title only while the history is scrolled', () => {
      const { container, rerender } = View({ entries: currentEntries, isScrolled: false })

      expect(container.innerHTML).not.toContain('after:bg-gradient-to-b')

      rerender(
        <StoryHistoryView
          hasHeading
          starName='Tipo número'
          starNumber={4}
          entries={currentEntries}
          audioFiles={{}}
          student={null}
          endRef={{ current: null }}
          topRef={{ current: null }}
          isScrolled
        />,
      )

      expect(container.innerHTML).toContain('after:bg-gradient-to-b')
    })

    it('should fade the top of a history without title only while it is scrolled', () => {
      const atTop = View({ hasHeading: false, entries: currentEntries })

      expect(atTop.container.innerHTML).not.toContain('bg-gradient-to-b')
      atTop.unmount()

      const scrolled = View({
        hasHeading: false,
        entries: currentEntries,
        isScrolled: true,
      })

      expect(scrolled.container.innerHTML).toContain('bg-gradient-to-b')
    })

    it('should render the marker that the hook watches at the top', () => {
      const topRef = createRef<HTMLDivElement>()

      View({ topRef })

      expect(topRef.current).toBeInstanceOf(HTMLDivElement)
    })
  })
})
