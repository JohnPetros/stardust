import { renderHook } from '@testing-library/react'

import { TextBlock } from '@stardust/core/global/structures'
import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'

import { formatSpecialCharacters } from '../formatSpecialCharacters'
import { useMdx } from '../useMdx'

jest.mock('uuid', () => ({ v4: () => 'block-key' }))

describe('useMdx', () => {
  const Hook = () => renderHook(() => useMdx())

  it('should parse a lottie block to a text with the encoded description', () => {
    const description = 'Um foguete {decola} <agora>'
    const textBlock = TextBlock.create({
      type: 'lottie',
      content: description,
      lottie: { fileName: 'rocket.json', highlightedBlocksCount: 0 },
    })
    const { result } = Hook()

    const [mdx] = result.current.parseTextBlocksToMdx([textBlock])

    expect(mdx).toMatch(/^<Text key=\{'block-key'\}\s+hasAnimation=\{false\}>/)
    expect(mdx).toContain(`>${formatSpecialCharacters(description, 'encode')}</Text>`)
    expect(mdx).not.toContain(description)
  })

  it('should parse a blocks block to a text with the encoded description', () => {
    const description = 'Guarde o {combustível} <agora>'
    const textBlock = TextBlocksFaker.fake({ type: 'blocks', content: description })
    const { result } = Hook()

    const [mdx] = result.current.parseTextBlocksToMdx([textBlock])

    expect(mdx).toMatch(/^<Text key=\{'block-key'\}\s+title=/)
    expect(mdx).toContain(`>${formatSpecialCharacters(description, 'encode')}</Text>`)
    expect(mdx).not.toContain(description)
  })

  it('should keep the parsing of a default block', () => {
    const textBlock = TextBlock.create({ type: 'default', content: 'Um texto {simples}' })
    const { result } = Hook()

    const [mdx] = result.current.parseTextBlocksToMdx([textBlock])

    expect(mdx).toContain(
      `>${formatSpecialCharacters('Um texto {simples}', 'encode')}</Text>`,
    )
  })
})
