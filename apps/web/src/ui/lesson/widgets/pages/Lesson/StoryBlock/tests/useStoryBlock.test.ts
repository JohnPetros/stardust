import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'
import { TextBlock } from '@stardust/core/lesson/structures'

import { useStoryBlock } from '../useStoryBlock'

describe('useStoryBlock', () => {
  it.each([
    ['default', 'panda', null],
    ['image', 'panda', null],
    ['list', 'panda', null],
    ['code', 'panda', null],
    ['user', 'student', null],
    ['quote', 'info', 'Informação'],
    ['alert', 'warning', 'Aviso'],
  ] as const)('should give the %s block the %s tone', (type, tone, label) => {
    const block = useStoryBlock(TextBlocksFaker.fake({ type }))

    expect(block.tone).toBe(tone)
    expect(block.label).toBe(label)
  })

  it('should use the panda balloon without a label for a question', () => {
    const block = useStoryBlock(null)

    expect(block).toMatchObject({ tone: 'panda', label: null, hasAudio: false })
  })

  it.each([
    ['default', 'Tipos de dados'],
    ['quote', 'Tipos de dados'],
    ['alert', 'Tipos de dados'],
    ['user', null],
    ['image', null],
    ['list', null],
    ['code', null],
  ] as const)('should show the title of a %s block: %s', (type, expected) => {
    const block = TextBlocksFaker.fake({ type, title: 'Tipos de dados' })

    expect(useStoryBlock(block).title).toBe(expected)
  })

  it('should show no title when the block has none', () => {
    const block = TextBlock.create({ type: 'default', content: 'Sem título' })

    expect(useStoryBlock(block).title).toBeNull()
  })

  it('should tell code and image blocks apart', () => {
    const code = TextBlocksFaker.fake({ type: 'code', isRunnable: true })
    const image = TextBlocksFaker.fake({ type: 'image' })

    expect(useStoryBlock(code)).toMatchObject({ isCode: true, isRunnable: true })
    expect(useStoryBlock(image)).toMatchObject({ isImage: true, isCode: false })
  })

  it.each([
    ['default', 'done', true],
    ['default', 'pending', false],
    ['user', 'done', false],
  ] as const)(
    'should offer narration for a %s block with %s audio: %s',
    (type, status, expected) => {
      const textBlock = TextBlock.create({
        ...TextBlocksFaker.fakeDto({ type }),
        audio: { fileName: 'bloco.mp3', voice: 'panda', status },
      })

      expect(useStoryBlock(textBlock).hasAudio).toBe(expected)
    },
  )

  it('should give the blocks of a block example only to it', () => {
    const example = useStoryBlock(TextBlocksFaker.fake({ type: 'blocks' }))
    const speech = useStoryBlock(TextBlocksFaker.fake({ type: 'default' }))

    expect(example.isBlocks).toBe(true)
    expect(example.blocks?.isRunnable.isTrue).toBe(false)
    expect(speech).toMatchObject({ isBlocks: false, blocks: null })
  })
})
