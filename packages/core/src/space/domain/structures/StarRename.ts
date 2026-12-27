import { Id } from '#global/domain/structures/Id'
import type { Name } from '#global/domain/structures/Name'
import { StarNameUnchangedError } from '../errors/StarNameUnchangedError'
import type { StarRenameDto } from './dtos'
import { StarLabel } from './StarLabel'

export class StarRename {
  private constructor(
    readonly starId: Id,
    readonly current: StarLabel,
    readonly next: StarLabel,
  ) {}

  static create(dto: StarRenameDto): StarRename {
    return new StarRename(
      Id.create(dto.starId),
      StarLabel.create(dto.current),
      StarLabel.create(dto.next),
    )
  }

  static toName(starId: Id, current: StarLabel, name: Name): StarRename {
    if (current.name.isEqualTo(name).isTrue) throw new StarNameUnchangedError()

    return new StarRename(starId, current, StarLabel.fromName(name))
  }

  static toPrevious(starId: Id, current: StarLabel, previous: StarLabel): StarRename {
    if (current.isEqualTo(previous).isTrue) throw new StarNameUnchangedError()

    return new StarRename(starId, current, previous)
  }

  get dto(): StarRenameDto {
    return {
      starId: this.starId.value,
      current: this.current.dto,
      next: this.next.dto,
    }
  }
}
