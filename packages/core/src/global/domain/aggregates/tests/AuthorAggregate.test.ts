import { AuthorAggregate } from '../AuthorAggregate'
import { AuthorAggregatesFaker } from '../fakers/AuthorAggregatesFaker'

describe('AuthorAggregate', () => {
  it('should identify the author entity with the aggregate id', () => {
    const dto = AuthorAggregatesFaker.fakeDto()

    const author = AuthorAggregate.create(dto)

    expect(author.dto).toEqual({ id: dto.id, entity: { id: dto.id, ...dto.entity } })
  })

  it('should keep the aggregate without an entity when none is given', () => {
    const { id } = AuthorAggregatesFaker.fakeDto()

    const author = AuthorAggregate.create({ id })

    expect(author.dto).toEqual({ id, entity: undefined })
  })
})
