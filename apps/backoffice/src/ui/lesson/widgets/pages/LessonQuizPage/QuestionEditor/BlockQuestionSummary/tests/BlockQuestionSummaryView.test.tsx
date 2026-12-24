import { render, screen } from '@testing-library/react'

import {
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { BlockQuestionSummaryView } from '../BlockQuestionSummaryView'

describe('BlockQuestionSummaryView', () => {
  const getValue = (label: string) => screen.getByText(label).nextSibling?.textContent
  const activity = {
    allowedBlocks: [
      { type: 'create-variable', maxCount: 2 },
      { type: 'show-value' },
      { type: 'number' },
      { type: 'get-variable' },
    ],
    initialAssembly: { stacks: [] },
  }

  it('should summarize an assembly question', () => {
    const question = BlockAssemblyQuestionsFaker.fakeDto({ activity })

    render(<BlockQuestionSummaryView question={question} />)

    expect(getValue('Tipo')).toBe('Montagem com blocos')
    expect(getValue('Enunciado')).toBe(question.stem)
    expect(getValue('Número de soluções aceitas')).toBe('1')
    expect(screen.getByText(/\(create-variable\)/)).toHaveTextContent('até 2')
    expect(screen.getByText(/\(show-value\)/)).toHaveTextContent('sem limite')
    expect(screen.queryByText('Cena')).not.toBeInTheDocument()
    expect(
      screen.getByText('Esta questão só pode ser movida ou removida.'),
    ).toBeInTheDocument()
  })

  it('should summarize an execution question with its inputs and scene', () => {
    const question = BlockExecutionQuestionsFaker.fakeDto({
      inputs: ['Ana'],
      scene: {
        kind: 'lottie',
        file: 'panel.json',
        description: 'Painel da nave',
        reactions: [{ when: 'any-output', segment: [0, 10] }],
      },
    })

    render(<BlockQuestionSummaryView question={question} />)

    expect(getValue('Tipo')).toBe('Execução com blocos')
    expect(getValue('Entradas')).toBe('Ana')
    expect(getValue('Cena')).toBe('panel.json')
    expect(getValue('Número de reações')).toBe('1')
    expect(
      screen.getByText('Esta questão só pode ser movida ou removida.'),
    ).toBeInTheDocument()
  })
})
