import { render, screen } from '@testing-library/react'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'

import { BlockExampleDetailsView } from '../BlockExampleDetailsView'

describe('BlockExampleDetailsView', () => {
  const View = (isRunnable: boolean, inputs?: string[]) =>
    render(
      <BlockExampleDetailsView
        description='Guarde o <combustível>'
        blocks={{ assembly: BlockAssembliesFaker.fakeDto(), isRunnable, inputs }}
      />,
    )

  const getValue = (label: string) => screen.getByText(label).nextSibling?.textContent

  it('should show the data of a runnable example and the warning', () => {
    View(true, ['Ana'])

    expect(getValue('Descrição')).toBe('Guarde o <combustível>')
    expect(getValue('Executável')).toBe('Sim')
    expect(getValue('Número de blocos')).toBe('4')
    expect(getValue('Número de entradas')).toBe('1')
    expect(
      screen.getByText('Este bloco só pode ser movido ou removido.'),
    ).toBeInTheDocument()
  })

  it('should show a non runnable example without inputs', () => {
    View(false)

    expect(getValue('Executável')).toBe('Não')
    expect(getValue('Número de entradas')).toBe('0')
  })
})
