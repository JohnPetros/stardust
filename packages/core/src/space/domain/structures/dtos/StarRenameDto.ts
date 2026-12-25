import type { StarLabelDto } from './StarLabelDto'

export type StarRenameDto = {
  starId: string
  current: StarLabelDto
  next: StarLabelDto
}
