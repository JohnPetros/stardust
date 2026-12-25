import { ValidationError } from '#global/domain/errors/ValidationError'
import { Id } from '#global/domain/structures/Id'
import { Name } from '#global/domain/structures/Name'
import { StarNameUnchangedError } from '../../errors/StarNameUnchangedError'
import { StarLabel } from '../StarLabel'
import { StarRename } from '../StarRename'

describe('StarRename Structure', () => {
  const starId = Id.create('11111111-1111-4111-8111-111111111111')
  const current = StarLabel.create({ name: 'Variáveis', slug: 'variaveis' })

  it('should be created from a dto and converted back to it', () => {
    const dto = {
      starId: starId.value,
      current: { name: 'Variáveis', slug: 'variaveis' },
      next: { name: 'Guardando valores', slug: 'um-link-qualquer' },
    }

    expect(StarRename.create(dto).dto).toEqual(dto)
  })

  it('should calculate the next label from a new name', () => {
    const rename = StarRename.toName(starId, current, Name.create('Guardando valores'))

    expect(rename.dto).toEqual({
      starId: starId.value,
      current: { name: 'Variáveis', slug: 'variaveis' },
      next: { name: 'Guardando valores', slug: 'guardando-valores' },
    })
  })

  it('should refuse a rename to the current name', () => {
    const label = StarLabel.create({ name: 'Variáveis', slug: 'link-antigo' })

    expect(() => StarRename.toName(starId, label, Name.create('Variáveis'))).toThrow(
      StarNameUnchangedError,
    )
  })

  it('should refuse a new name without letters or numbers', () => {
    expect(() => StarRename.toName(starId, current, Name.create('???'))).toThrow(
      ValidationError,
    )
  })

  it('should go back to a previous label whose slug does not come from the name', () => {
    const previous = StarLabel.create({
      name: 'Laços',
      slug: 'lacos-trilha-anterior',
    })

    const rename = StarRename.toPrevious(starId, current, previous)

    expect(rename.next.dto).toEqual({ name: 'Laços', slug: 'lacos-trilha-anterior' })
  })

  it('should go back to the same name when only the slug differs', () => {
    const previous = StarLabel.create({
      name: 'Variáveis',
      slug: 'variaveis-trilha-anterior',
    })

    const rename = StarRename.toPrevious(starId, current, previous)

    expect(rename.next.slug.value).toBe('variaveis-trilha-anterior')
  })

  it('should refuse going back when the star already has the previous label', () => {
    const previous = StarLabel.create({ name: 'Variáveis', slug: 'variaveis' })

    expect(() => StarRename.toPrevious(starId, current, previous)).toThrow(
      StarNameUnchangedError,
    )
  })
})
