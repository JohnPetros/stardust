import { ValidationError } from '#global/domain/errors/ValidationError'
import { Image } from '../../../global/domain/structures/Image'
import { Logical } from '../../../global/domain/structures/Logical'
import { Name } from '../../../global/domain/structures/Name'
import { StringValidation } from '../../../global/libs'
import type { TextBlockDto } from '../../../global/domain/structures/dtos'
import type { TextBlockType } from '../../../global/domain/types'
import { TextBlockAudio } from './TextBlockAudio'
import { TextBlockBlocks } from './TextBlockBlocks'
import { TextBlockLottie } from './TextBlockLottie'

type TextBlockProps = {
  type: TextBlockType
  content: string
  title?: Name
  picture?: Image
  isRunnable: Logical
  audio?: TextBlockAudio
  lottie?: TextBlockLottie
  blocks?: TextBlockBlocks
}

export class TextBlock {
  readonly type: TextBlockType
  readonly content: string
  readonly isRunnable: Logical
  readonly title?: Name
  readonly picture?: Image
  readonly audio?: TextBlockAudio
  readonly lottie?: TextBlockLottie
  readonly blocks?: TextBlockBlocks

  private constructor(props: TextBlockProps) {
    this.type = props.type
    this.content = props.content
    this.isRunnable = props.isRunnable
    if (props.title) this.title = props.title
    if (props.picture) this.picture = props.picture
    if (props.audio) this.audio = props.audio
    if (props.lottie) this.lottie = props.lottie
    if (props.blocks) this.blocks = props.blocks
  }

  static create(dto: TextBlockDto) {
    if (!TextBlock.isType(dto.type)) {
      throw new Error()
    }

    TextBlock.assertLottieData(dto)
    TextBlock.assertBlocksData(dto)

    return new TextBlock({
      type: dto.type,
      content: dto.content,
      title: dto.title ? Name.create(dto.title) : undefined,
      picture: dto.picture ? Image.create(dto.picture) : undefined,
      isRunnable: dto.isRunnable
        ? Logical.create(dto.isRunnable)
        : Logical.createAsFalse(),
      audio: dto.audio ? TextBlockAudio.create(dto.audio) : undefined,
      lottie: dto.lottie ? TextBlockLottie.create(dto.lottie) : undefined,
      blocks: dto.blocks ? TextBlockBlocks.create(dto.blocks) : undefined,
    })
  }

  static isType(type: string): type is TextBlockType {
    new StringValidation(type, 'Text Block Type')
      .oneOf([
        'default',
        'quote',
        'alert',
        'list',
        'image',
        'code',
        'code-line',
        'user',
        'lottie',
        'blocks',
      ])
      .validate()

    return true
  }

  setTitle(title: string) {
    return this.clone({ title: Name.create(title) })
  }

  setPicture(picture: string) {
    return this.clone({ picture: Image.create(picture) })
  }

  setIsRunnable(isRunnable: boolean) {
    return this.clone({
      isRunnable: Logical.create(isRunnable),
    })
  }

  setAudio(audio: TextBlockAudio) {
    return this.clone({ audio })
  }

  removeAudio() {
    return this.clone({ audio: undefined })
  }

  get dto(): TextBlockDto {
    return {
      type: this.type,
      content: this.content,
      // Block examples keep their own flag and reject the top-level fields.
      ...(this.blocks
        ? {}
        : { isRunnable: this.isRunnable.value, picture: this.picture?.value }),
      title: this.title?.value,
      ...(this.audio ? { audio: this.audio.dto } : {}),
      ...(this.lottie ? { lottie: this.lottie.dto } : {}),
      ...(this.blocks ? { blocks: this.blocks.dto } : {}),
    }
  }

  get isLottie(): Logical {
    return Logical.create(this.type === 'lottie')
  }

  get isBlocks(): Logical {
    return Logical.create(this.type === 'blocks')
  }

  get canHaveAudio(): Logical {
    return Logical.create(
      this.type === 'default' ||
        this.type === 'alert' ||
        this.type === 'quote' ||
        this.type === 'image',
    )
  }

  private static assertLottieData(dto: TextBlockDto) {
    if (dto.type !== 'lottie') {
      if (dto.lottie !== undefined) {
        throw new ValidationError([
          { name: 'Lottie', messages: ['só é permitido em blocos do tipo lottie'] },
        ])
      }
      return
    }

    if (!dto.lottie) {
      throw new ValidationError([
        { name: 'Lottie', messages: ['é obrigatório em blocos do tipo lottie'] },
      ])
    }

    if (!dto.content?.trim()) {
      throw new ValidationError([
        { name: 'Descrição do Lottie', messages: ['não pode ser vazia'] },
      ])
    }
  }

  private static assertBlocksData(dto: TextBlockDto) {
    if (dto.type !== 'blocks') {
      if (dto.blocks !== undefined) {
        throw new ValidationError([
          { name: 'Blocos', messages: ['só são permitidos em blocos do tipo blocks'] },
        ])
      }
      return
    }

    if (!dto.blocks) {
      throw new ValidationError([
        { name: 'Blocos', messages: ['são obrigatórios em blocos do tipo blocks'] },
      ])
    }

    if (!dto.content?.trim()) {
      throw new ValidationError([
        { name: 'Descrição dos blocos', messages: ['não pode ser vazia'] },
      ])
    }

    const forbidden = [dto.picture, dto.isRunnable, dto.audio, dto.lottie]

    if (forbidden.some((value) => value !== undefined)) {
      throw new ValidationError([
        {
          name: 'Blocos',
          messages: ['não aceitam imagem, execução de código, áudio ou lottie'],
        },
      ])
    }
  }

  private clone(dto?: Partial<TextBlockProps>) {
    return new TextBlock({
      type: this.type,
      content: this.content,
      isRunnable: this.isRunnable,
      title: this.title,
      picture: this.picture,
      audio: this.audio,
      lottie: this.lottie,
      blocks: this.blocks,
      ...dto,
    })
  }
}
