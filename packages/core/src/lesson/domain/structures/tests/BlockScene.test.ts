import { ValidationError } from '#global/domain/errors/ValidationError'

import { BlockScene } from '../BlockScene'
import type { BlockSceneDto } from '../dtos/BlockSceneDto'

const lottie: BlockSceneDto = {
  kind: 'lottie',
  file: 'ship-panel.json',
  description: 'Painel da nave',
  caption: 'Painel',
  reactions: [
    { when: { output: '45' }, segment: [30, 60], showValue: true },
    { when: 'any-output', segment: [0, 30] },
  ],
}

const image: BlockSceneDto = {
  kind: 'image',
  file: 'ship.png',
  description: 'Nave',
  reactions: [{ when: 'any-output', image: 'ship-on.png' }],
}

describe('BlockScene Structure', () => {
  it.each([lottie, image])('should keep the data of a $kind scene', (dto) => {
    expect(BlockScene.create(dto).dto).toEqual(dto)
  })

  it('should react to each output in order with the first matching reaction', () => {
    const scene = BlockScene.create(lottie)

    expect(scene.getReactions(['10', '45'])).toEqual([
      { reaction: lottie.reactions[1], value: '10' },
      { reaction: lottie.reactions[0], value: '45' },
    ])
  })

  it('should skip an output without a reaction', () => {
    const scene = BlockScene.create({
      ...lottie,
      reactions: [lottie.reactions[0] as BlockSceneDto['reactions'][number]],
    })

    expect(scene.getReactions(['10'])).toEqual([])
  })

  it.each<[string, unknown]>([
    ['there is no data', undefined],
    ['the kind is unknown', { ...lottie, kind: 'video' }],
    ['the lottie file is not a json name', { ...lottie, file: 'Ship.png' }],
    ['the image file is not an image', { ...image, file: 'ship.json' }],
    ['the description is empty', { ...lottie, description: ' ' }],
    ['the caption is empty', { ...lottie, caption: '' }],
    ['there are no reactions', { ...lottie, reactions: undefined }],
    ['a reaction has no condition', { ...lottie, reactions: [{ segment: [0, 1] }] }],
    ['a reaction is missing', { ...lottie, reactions: [null] }],
    [
      'the value flag is not boolean',
      {
        ...lottie,
        reactions: [{ when: 'any-output', segment: [0, 1], showValue: 'yes' }],
      },
    ],
    [
      'a lottie reaction has an image',
      { ...lottie, reactions: [{ when: 'any-output', segment: [0, 1], image: 'a.png' }] },
    ],
    [
      'a lottie reaction has no segment',
      { ...lottie, reactions: [{ when: 'any-output' }] },
    ],
    [
      'a segment has one frame',
      { ...lottie, reactions: [{ when: 'any-output', segment: [1] }] },
    ],
    [
      'a segment is reversed',
      { ...lottie, reactions: [{ when: 'any-output', segment: [2, 2] }] },
    ],
    [
      'a segment is negative',
      { ...lottie, reactions: [{ when: 'any-output', segment: [-1, 2] }] },
    ],
    [
      'a segment is fractional',
      { ...lottie, reactions: [{ when: 'any-output', segment: [0, 1.5] }] },
    ],
    [
      'an image reaction has a segment',
      { ...image, reactions: [{ when: 'any-output', image: 'a.png', segment: [0, 1] }] },
    ],
    ['an image reaction has no image', { ...image, reactions: [{ when: 'any-output' }] }],
  ])('should reject a scene when %s', (_, invalid) => {
    expect(() => BlockScene.create(invalid as BlockSceneDto)).toThrow(ValidationError)
  })
})
