import { render, screen } from '@testing-library/react'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import { BlockAssembly, BlockScene } from '@stardust/core/lesson/structures'

import { BlockQuestionView } from '../BlockQuestionView'

jest.mock('@/ui/lesson/widgets/components/BlockWorkspace', () => ({
  BlockWorkspace: ({ kind }: { kind: string }) => (
    <div data-testid='workspace'>{kind}</div>
  ),
}))
jest.mock('../BlockSceneCard', () => ({
  BlockSceneCard: () => <div data-testid='scene' />,
}))

const scene = BlockScene.create({
  kind: 'lottie',
  file: 'panel.json',
  description: 'Painel da nave',
  reactions: [],
})

const View = (kind: 'question' | 'history', withScene: boolean) =>
  render(
    <BlockQuestionView
      workspace={{
        kind,
        code: '',
        assembly: BlockAssembly.create(BlockAssembliesFaker.fakeDto()),
      }}
      scene={withScene ? scene : null}
      sceneRunId={0}
      sceneOutputs={[]}
      onSceneStateChange={jest.fn()}
    />,
  )

describe('BlockQuestionView', () => {
  it('should put the scene before the workspace', () => {
    View('question', true)

    expect(screen.getByTestId('scene')).toBeInTheDocument()
    expect(screen.getByTestId('workspace')).toHaveTextContent('question')
  })

  it('should show only the workspace without a scene', () => {
    View('question', false)

    expect(screen.queryByTestId('scene')).not.toBeInTheDocument()
    expect(screen.getByTestId('workspace')).toBeInTheDocument()
  })

  it('should show only the approved assembly in the history', () => {
    View('history', true)

    expect(screen.queryByTestId('scene')).not.toBeInTheDocument()
    expect(screen.getByTestId('workspace')).toHaveTextContent('history')
  })
})
