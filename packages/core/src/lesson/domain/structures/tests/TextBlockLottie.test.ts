import { ValidationError } from '#global/domain/errors/ValidationError'

import { TextBlockLottie } from '../TextBlockLottie'

const makeDto = () => ({
  fileName: 'provisional-hangar.json',
  caption: 'Hangar da nave',
  highlightedBlocksCount: 2,
})

describe('TextBlockLottie Structure', () => {
  it('should create the structure and serialize it back', () => {
    const lottie = TextBlockLottie.create(makeDto())

    expect(lottie.fileName.value).toBe('provisional-hangar.json')
    expect(lottie.caption?.value).toBe('Hangar da nave')
    expect(lottie.highlightedBlocksCount.value).toBe(2)
    expect(lottie.dto).toEqual(makeDto())
  })

  it('should not serialize a caption that was not given', () => {
    const lottie = TextBlockLottie.create({
      fileName: 'a.json',
      highlightedBlocksCount: 0,
    })

    expect(lottie.caption).toBeUndefined()
    expect(lottie.dto).not.toHaveProperty('caption')
    expect(lottie.dto).toEqual({ fileName: 'a.json', highlightedBlocksCount: 0 })
  })

  it.each([
    '',
    'hangar',
    'Hangar.json',
    'han gar.json',
    '../hangar.json',
    'folder/hangar.json',
    'hangar.json.png',
  ])('should reject the file name "%s"', (fileName) => {
    expect(() => TextBlockLottie.create({ ...makeDto(), fileName })).toThrow(
      ValidationError,
    )
  })

  it.each(['', '   '])('should reject the empty caption "%s"', (caption) => {
    expect(() => TextBlockLottie.create({ ...makeDto(), caption })).toThrow(
      ValidationError,
    )
  })

  it.each([-1, 1.5, Number.NaN])(
    'should reject the highlighted blocks count %s',
    (highlightedBlocksCount) => {
      expect(() =>
        TextBlockLottie.create({ ...makeDto(), highlightedBlocksCount }),
      ).toThrow(ValidationError)
    },
  )
})
