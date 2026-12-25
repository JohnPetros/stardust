import { Id } from '#global/domain/structures/Id'
import { Text } from '#global/domain/structures/Text'
import { BackofficeSession } from '../BackofficeSession'
import { BackofficeSessionsFaker } from '../fakers/BackofficeSessionsFaker'

describe('BackofficeSession Entity', () => {
  const createdAt = new Date('2026-01-10T12:00:00.000Z')
  const expiresAt = new Date('2026-01-17T12:00:00.000Z')
  const accountId = Id.create('11111111-1111-4111-8111-111111111111')

  it('should open a session that lasts seven days', () => {
    const session = BackofficeSession.open(Text.create('hash'), accountId, createdAt)

    expect(session.codeHash.value).toBe('hash')
    expect(session.accountId.value).toBe(accountId.value)
    expect(session.createdAt).toEqual(createdAt)
    expect(session.expiresAt).toEqual(expiresAt)
    expect(session.revokedAt).toBeUndefined()
    expect(session.id.value).toEqual(expect.any(String))
  })

  it('should be created from a dto and converted back to it', () => {
    const dto = BackofficeSessionsFaker.fakeDto({
      revokedAt: new Date('2026-01-12T12:00:00.000Z'),
    })

    expect(BackofficeSession.create(dto).dto).toEqual(dto)
  })

  it.each([
    { moment: '2026-01-17T11:59:59.999Z', isActive: true },
    { moment: '2026-01-17T12:00:00.000Z', isActive: false },
    { moment: '2026-01-17T12:00:00.001Z', isActive: false },
  ])('should answer $isActive at $moment', ({ moment, isActive }) => {
    const session = BackofficeSessionsFaker.fake({ createdAt, expiresAt })

    expect(session.isActiveAt(new Date(moment)).isTrue).toBe(isActive)
  })

  it('should not be active after being revoked', () => {
    const session = BackofficeSessionsFaker.fake({
      createdAt,
      expiresAt,
      revokedAt: new Date('2026-01-11T12:00:00.000Z'),
    })

    expect(session.isActiveAt(new Date('2026-01-12T12:00:00.000Z')).isTrue).toBe(false)
  })
})
