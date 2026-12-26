import { ValidationError } from '#global/domain/errors/ValidationError'
import { Logical } from '#global/domain/structures/Logical'
import { Name } from '#global/domain/structures/Name'
import { Text } from '#global/domain/structures/Text'
import type { StarLabelDto } from './dtos'

const NAME_MIN_LENGTH = 3
const NAME_MAX_LENGTH = 100

export class StarLabel {
  private constructor(
    readonly name: Name,
    readonly slug: Text,
  ) {}

  static create(dto: StarLabelDto): StarLabel {
    return new StarLabel(Name.create(dto.name), Text.create(dto.slug))
  }

  // The rules of a new name. Stored labels, given back by `create`, are not held to them.
  static fromName(name: Name): StarLabel {
    const { length } = name.value
    const isTrimmed = name.value === name.value.trim()

    if (!isTrimmed || length < NAME_MIN_LENGTH || length > NAME_MAX_LENGTH) {
      throw new ValidationError([
        {
          name: 'name',
          messages: ['deve ter de 3 a 100 caracteres, sem espaços nas pontas'],
        },
      ])
    }

    const slug = Text.create(name.slug.value)

    if (slug.isEmpty.isTrue) {
      throw new ValidationError([
        { name: 'name', messages: ['deve conter letras ou números'] },
      ])
    }

    return new StarLabel(name, slug)
  }

  isEqualTo(label: StarLabel): Logical {
    const hasSameSlug = Logical.create(this.slug.value === label.slug.value)

    return this.name.isEqualTo(label.name).and(hasSameSlug)
  }

  get dto(): StarLabelDto {
    return {
      name: this.name.value,
      slug: this.slug.value,
    }
  }
}
