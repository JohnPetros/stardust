import type { TextBlockLottieDto } from '#global/domain/entities/dtos/TextBlockLottieDto'
import { ValidationError } from '#global/domain/errors/ValidationError'
import { Integer } from '#global/domain/structures/Integer'
import { Text } from '#global/domain/structures/Text'

const FILE_NAME_PATTERN = /^[a-z0-9-]+\.json$/

type TextBlockLottieProps = {
  fileName: Text
  caption?: Text
  highlightedBlocksCount: Integer
}

export class TextBlockLottie {
  readonly fileName: Text
  readonly caption?: Text
  readonly highlightedBlocksCount: Integer

  private constructor(props: TextBlockLottieProps) {
    this.fileName = props.fileName
    this.highlightedBlocksCount = props.highlightedBlocksCount
    if (props.caption) this.caption = props.caption
  }

  static create(dto: TextBlockLottieDto): TextBlockLottie {
    if (!FILE_NAME_PATTERN.test(dto.fileName)) {
      TextBlockLottie.reject(
        'Arquivo do Lottie',
        'deve ser um nome de arquivo .json válido',
      )
    }

    if (dto.caption !== undefined && dto.caption.trim().length === 0) {
      TextBlockLottie.reject('Legenda do Lottie', 'não pode ser vazia')
    }

    if (!Number.isInteger(dto.highlightedBlocksCount)) {
      TextBlockLottie.reject('Blocos acompanhados', 'deve ser um número inteiro')
    }

    return new TextBlockLottie({
      fileName: Text.create(dto.fileName, 'Arquivo do Lottie'),
      caption:
        dto.caption === undefined
          ? undefined
          : Text.create(dto.caption, 'Legenda do Lottie'),
      highlightedBlocksCount: Integer.create(
        dto.highlightedBlocksCount,
        'Blocos acompanhados',
      ),
    })
  }

  get dto(): TextBlockLottieDto {
    return {
      fileName: this.fileName.value,
      ...(this.caption ? { caption: this.caption.value } : {}),
      highlightedBlocksCount: this.highlightedBlocksCount.value,
    }
  }

  private static reject(name: string, message: string): never {
    throw new ValidationError([{ name, messages: [message] }])
  }
}
