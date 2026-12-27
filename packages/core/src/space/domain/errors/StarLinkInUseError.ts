import { ConflictError } from '#global/domain/errors/ConflictError'

export class StarLinkInUseError extends ConflictError {
  constructor() {
    super('O link desse nome já é usado por outra estrela')
  }
}
