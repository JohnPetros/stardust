import { render, screen } from '@testing-library/react'

import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'

import type { TextBlockEditorItem } from '../../../types'
import { TextBlockCardView } from '../TextBlockCardView'

jest.mock('../BlockContentField', () => ({
  BlockContentField: () => <textarea aria-label='Conteúdo' />,
}))
jest.mock('../BlockAudioControls', () => ({
  BlockAudioControls: () => <div>controles de áudio</div>,
}))
jest.mock('../BlockPictureField', () => ({
  BlockPictureField: () => <div>campo de imagem</div>,
}))
jest.mock('../BlockRunnableField', () => ({
  BlockRunnableField: () => <div>campo de execução</div>,
}))
jest.mock('../BlockActions', () => ({ BlockActions: () => null }))

describe('TextBlockCardView', () => {
  const View = (type: 'default' | 'lottie' | 'blocks') => {
    const isLottie = type === 'lottie'
    const isBlocks = type === 'blocks'
    const isEditable = !isLottie && !isBlocks
    const item: TextBlockEditorItem = {
      ...TextBlocksFaker.fakeDto({ type }),
      id: 'block-id',
      type,
    }

    render(
      <TextBlockCardView
        item={item}
        isExpanded
        isLottie={isLottie}
        isBlocks={isBlocks}
        previewContent={item.content}
        canShowPictureField={isEditable}
        canShowRunnableField={false}
        canHaveAudio={isEditable}
        hasStoredAudioFile={false}
        isGenerateAudioDisabled={false}
        audioVoices={[]}
        isGeneratingAudio={false}
        isRemovingAudio={false}
        contentLabel='Conteúdo'
        onExpand={jest.fn()}
        onRemove={jest.fn()}
        onContentChange={jest.fn()}
        onPictureChange={jest.fn()}
        onRunnableChange={jest.fn()}
        onAudioVoiceChange={jest.fn()}
        onGenerateAudio={jest.fn()}
        onCancelAudio={jest.fn()}
        onRemoveAudio={jest.fn()}
      />,
    )

    return item
  }

  it('should render a lottie block without editable fields', () => {
    const item = View('lottie')

    expect(screen.getByText(item.lottie?.fileName as string)).toBeInTheDocument()
    expect(
      screen.getByText('Este bloco só pode ser movido ou removido.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByText('controles de áudio')).not.toBeInTheDocument()
    expect(screen.queryByText('campo de imagem')).not.toBeInTheDocument()
    expect(screen.queryByText('campo de execução')).not.toBeInTheDocument()
  })

  it('should render a blocks block without editable fields', () => {
    const item = View('blocks')

    expect(screen.getByText('blocks')).toBeInTheDocument()
    expect(screen.getByText('Número de blocos')).toBeInTheDocument()
    expect(screen.getAllByText(item.content).length).toBeGreaterThan(0)
    expect(
      screen.getByText('Este bloco só pode ser movido ou removido.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByText('controles de áudio')).not.toBeInTheDocument()
    expect(screen.queryByText('campo de imagem')).not.toBeInTheDocument()
    expect(screen.queryByText('campo de execução')).not.toBeInTheDocument()
  })

  it('should keep the content field of a common block', () => {
    View('default')

    expect(screen.getByRole('textbox', { name: 'Conteúdo' })).toBeInTheDocument()
    expect(
      screen.queryByText('Este bloco só pode ser movido ou removido.'),
    ).not.toBeInTheDocument()
  })
})
