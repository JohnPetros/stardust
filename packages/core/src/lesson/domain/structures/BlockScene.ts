import { ValidationError } from '#global/domain/errors/ValidationError'
import { Image } from '#global/domain/structures/Image'

import type { BlockSceneDto, BlockSceneReactionDto } from './dtos/BlockSceneDto'

// jsdom, used by the app tests, has no structuredClone; these DTOs are plain JSON.
function copyPlainData<Data>(data: Data): Data {
  return JSON.parse(JSON.stringify(data))
}

const LOTTIE_FILE_PATTERN = /^[a-z0-9-]+\.json$/

export class BlockScene {
  private constructor(private readonly data: BlockSceneDto) {}

  static create(dto: BlockSceneDto): BlockScene {
    if (dto?.kind !== 'image' && dto?.kind !== 'lottie') {
      BlockScene.reject('o tipo deve ser image ou lottie')
    }

    if (dto.kind === 'lottie' && !LOTTIE_FILE_PATTERN.test(dto.file)) {
      BlockScene.reject('o arquivo deve ser um nome de arquivo .json válido')
    }

    if (dto.kind === 'image') Image.create(dto.file)

    if (!BlockScene.isFilled(dto.description)) {
      BlockScene.reject('a descrição não pode ser vazia')
    }

    if (dto.caption !== undefined && !BlockScene.isFilled(dto.caption)) {
      BlockScene.reject('a legenda não pode ser vazia')
    }

    if (!Array.isArray(dto.reactions)) {
      BlockScene.reject('deve ter uma lista de reações')
    }

    for (const reaction of dto.reactions) BlockScene.validateReaction(reaction, dto.kind)

    return new BlockScene(copyPlainData(dto))
  }

  getReactions(outputs: string[]): { reaction: BlockSceneReactionDto; value: string }[] {
    return outputs.flatMap((value) => {
      const reaction = this.data.reactions.find(
        ({ when }) => when === 'any-output' || when.output === value,
      )

      return reaction ? [{ reaction: copyPlainData(reaction), value }] : []
    })
  }

  get dto(): BlockSceneDto {
    return copyPlainData(this.data)
  }

  private static validateReaction(
    reaction: BlockSceneReactionDto,
    kind: BlockSceneDto['kind'],
  ): void {
    const when = reaction?.when

    if (when !== 'any-output' && typeof when?.output !== 'string') {
      BlockScene.reject('tem uma reação sem condição válida')
    }

    if (reaction.showValue !== undefined && typeof reaction.showValue !== 'boolean') {
      BlockScene.reject('tem uma reação com exibição de valor inválida')
    }

    if (kind === 'lottie') {
      if (reaction.image !== undefined) {
        BlockScene.reject('cena lottie não aceita imagem na reação')
      }

      if (!BlockScene.isSegment(reaction.segment)) {
        BlockScene.reject('cena lottie exige um trecho de quadros em cada reação')
      }

      return
    }

    if (reaction.segment !== undefined) {
      BlockScene.reject('cena de imagem não aceita trecho de quadros na reação')
    }

    if (reaction.image === undefined) {
      BlockScene.reject('cena de imagem exige uma imagem em cada reação')
    }

    Image.create(reaction.image)
  }

  private static isSegment(segment: unknown): boolean {
    if (!Array.isArray(segment) || segment.length !== 2) return false

    const [start, end] = segment

    return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end
  }

  private static isFilled(value: unknown): boolean {
    return typeof value === 'string' && value.trim().length > 0
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Cena', messages: [message] }])
  }
}
