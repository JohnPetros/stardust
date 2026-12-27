import { ValidationError } from '#global/domain/errors/ValidationError'
import { Name } from '#global/domain/structures/Name'
import { StarLabel } from '../StarLabel'

describe('StarLabel Structure', () => {
  it('should keep the stored name and slug without normalization', () => {
    const label = StarLabel.create({
      name: '  Variáveis  ',
      slug: 'Variaveis--trilha-anterior',
    })

    expect(label.dto).toEqual({
      name: '  Variáveis  ',
      slug: 'Variaveis--trilha-anterior',
    })
  })

  it('should calculate the slug from a new name', () => {
    const label = StarLabel.fromName(Name.create('Guardando valores'))

    expect(label.dto).toEqual({ name: 'Guardando valores', slug: 'guardando-valores' })
  })

  it('should remove accents from the calculated slug', () => {
    const label = StarLabel.fromName(Name.create('Variáveis'))

    expect(label.slug.value).toBe('variaveis')
  })

  it('should refuse a name that results in an empty slug', () => {
    expect(() => StarLabel.fromName(Name.create('!!!'))).toThrow(ValidationError)
  })

  it.each(['ab', 'a'.repeat(101), ' Guardando valores', 'Guardando valores '])(
    'should refuse the new name "%s"',
    (name) => {
      expect(() => StarLabel.fromName(Name.create(name))).toThrow(ValidationError)
    },
  )

  it.each(['abc', 'a'.repeat(100)])('should accept the new name "%s"', (name) => {
    expect(StarLabel.fromName(Name.create(name)).name.value).toBe(name)
  })

  it('should be equal to a label with the same name and slug', () => {
    const label = StarLabel.create({ name: 'Variáveis', slug: 'variaveis' })

    const sameLabel = StarLabel.create({ name: 'Variáveis', slug: 'variaveis' })

    expect(label.isEqualTo(sameLabel).isTrue).toBe(true)
  })

  it.each([
    { name: 'variáveis', slug: 'variaveis' },
    { name: 'Variáveis ', slug: 'variaveis' },
    { name: 'Variáveis', slug: 'Variaveis' },
    { name: 'Variáveis', slug: 'variaveis-trilha-anterior' },
    { name: 'Laços', slug: 'lacos' },
  ])('should differ from the label $name / $slug', (dto) => {
    const label = StarLabel.create({ name: 'Variáveis', slug: 'variaveis' })

    expect(label.isEqualTo(StarLabel.create(dto)).isTrue).toBe(false)
  })
})
