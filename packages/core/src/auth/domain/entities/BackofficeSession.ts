import { Entity } from '#global/domain/abstracts/Entity'
import { Id } from '#global/domain/structures/Id'
import { Logical } from '#global/domain/structures/Logical'
import { Text } from '#global/domain/structures/Text'
import { Datetime } from '#global/libs/index'
import type { BackofficeSessionDto } from './dtos'

type BackofficeSessionProps = {
  codeHash: Text
  accountId: Id
  createdAt: Date
  expiresAt: Date
  revokedAt?: Date
}

export class BackofficeSession extends Entity<BackofficeSessionProps> {
  static readonly DURATION_IN_DAYS = 7

  private constructor(props: BackofficeSessionProps, id?: string) {
    super(props, id)
  }

  static create(dto: BackofficeSessionDto): BackofficeSession {
    return new BackofficeSession(
      {
        codeHash: Text.create(dto.codeHash),
        accountId: Id.create(dto.accountId),
        createdAt: dto.createdAt,
        expiresAt: dto.expiresAt,
        revokedAt: dto.revokedAt,
      },
      dto.id,
    )
  }

  static open(codeHash: Text, accountId: Id, createdAt: Date): BackofficeSession {
    const durationInHours = BackofficeSession.DURATION_IN_DAYS * 24

    return new BackofficeSession({
      codeHash,
      accountId,
      createdAt,
      expiresAt: new Datetime(createdAt).addHours(durationInHours),
    })
  }

  isActiveAt(moment: Date): Logical {
    const isRevoked = this.revokedAt !== undefined
    const isExpired = moment.getTime() >= this.expiresAt.getTime()

    return Logical.create(!isRevoked && !isExpired)
  }

  get codeHash(): Text {
    return this.props.codeHash
  }

  get accountId(): Id {
    return this.props.accountId
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get expiresAt(): Date {
    return this.props.expiresAt
  }

  get revokedAt(): Date | undefined {
    return this.props.revokedAt
  }

  get dto(): BackofficeSessionDto {
    return {
      id: this.id.value,
      codeHash: this.codeHash.value,
      accountId: this.accountId.value,
      createdAt: this.createdAt,
      expiresAt: this.expiresAt,
      revokedAt: this.revokedAt,
    }
  }
}
