import { getCodeLines } from '../getCodeLines'

describe('getCodeLines', () => {
  it('should colour keywords, calls, numbers and strings of each line', () => {
    const lines = getCodeLines('var total1 = 25.5\nescreva("se 2")\n')

    expect(lines).toEqual([
      [
        { text: 'var', kind: 'keyword' },
        { text: ' total1 = ', kind: 'plain' },
        { text: '25.5', kind: 'number' },
      ],
      [
        { text: 'escreva', kind: 'call' },
        { text: '(', kind: 'plain' },
        { text: '"se 2"', kind: 'string' },
        { text: ')', kind: 'plain' },
      ],
    ])
  })

  it('should not take a part of a name for a keyword', () => {
    expect(getCodeLines('senha_e = não_vazio')).toEqual([
      [{ text: 'senha_e = não_vazio', kind: 'plain' }],
    ])
  })
})
