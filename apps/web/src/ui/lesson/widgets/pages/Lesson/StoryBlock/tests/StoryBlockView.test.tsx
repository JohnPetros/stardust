import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'

import { StoryBlockView } from '../StoryBlockView'

jest.mock('@/ui/global/widgets/components/Mdx', () => ({
  Mdx: ({ children }: { children: string }) => <div data-testid='mdx'>{children}</div>,
}))

jest.mock('@/ui/global/widgets/components/CodeSnippet', () => ({
  CodeSnippet: ({ code, isRunnable }: { code: string; isRunnable: boolean }) => (
    <pre data-testid='code-snippet' data-runnable={isRunnable}>
      {code}
    </pre>
  ),
}))

jest.mock('@/ui/global/widgets/components/Speaker', () => ({
  Speaker: ({ fileName }: { fileName: string }) => (
    <button type='button'>{`Narração ${fileName}`}</button>
  ),
}))

jest.mock('@/ui/global/widgets/components/UserAvatar', () => ({
  UserAvatar: ({ avatarName }: { avatarName: string }) => (
    <span>{`Avatar ${avatarName}`}</span>
  ),
}))

type Props = ComponentProps<typeof StoryBlockView>

describe('StoryBlockView', () => {
  const View = (props: Partial<Props> = {}) =>
    render(
      <StoryBlockView
        tone='panda'
        label={null}
        title={null}
        content='A nave decolou.'
        pictureUrl='https://cdn.local/panda.jpg'
        student={null}
        isImage={false}
        isCode={false}
        isRunnable={false}
        chunkIndex={0}
        isActive={false}
        isHighlighted={false}
        {...props}
      />,
    )

  it('should show the panda picture and the content without a label', () => {
    const { container } = View()

    expect(screen.getByTestId('mdx')).toHaveTextContent('A nave decolou.')
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(screen.queryByText('Panda')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should show the label and the title of an information block', () => {
    View({ tone: 'info', label: 'Informação', title: 'Tipos de dados' })

    expect(screen.getByText('Informação')).toBeInTheDocument()
    expect(screen.getByText('Tipos de dados')).toBeInTheDocument()
  })

  it('should show the student avatar on a student block', () => {
    View({ tone: 'student', student: { name: 'Apollo', image: 'apollo.png' } })

    expect(screen.getByText('Avatar Apollo')).toBeInTheDocument()
  })

  it('should render code with the code snippet', () => {
    View({ isCode: true, isRunnable: true, content: 'escreva(1)', pictureUrl: null })

    expect(screen.getByTestId('code-snippet')).toHaveTextContent('escreva(1)')
    expect(screen.getByTestId('code-snippet')).toHaveAttribute('data-runnable', 'true')
    expect(screen.queryByTestId('mdx')).not.toBeInTheDocument()
  })

  it('should offer the narration only when the block has an audio file', () => {
    View({ audioFile: 'bloco.mp3' })

    expect(screen.getByRole('button', { name: 'Narração bloco.mp3' })).toBeInTheDocument()
  })

  it('should keep the picture inside the balloon of an image block', () => {
    const { container } = View({ isImage: true })

    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(container.querySelector('img')).toHaveAttribute('width', '180')
  })

  it('should drop the avatar of the highlighted block', () => {
    const { container } = View({ isHighlighted: true })

    expect(container.querySelector('img')).not.toBeInTheDocument()
  })
})
