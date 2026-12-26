import { mock, type Mock } from 'ts-jest-mocker'

import { Id } from '#global/domain/structures/Id'
import { AdminPasswordDeniedError } from '../../domain/errors'
import type { AccountCredentialsProvider } from '../../interfaces'
import { VerifyAdminPasswordUseCase } from '../VerifyAdminPasswordUseCase'

const ACCOUNT_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_ACCOUNT_ID = '22222222-2222-4222-8222-222222222222'

describe('Verify Admin Password Use Case', () => {
  let credentialsProvider: Mock<AccountCredentialsProvider>
  let useCase: VerifyAdminPasswordUseCase

  const request = {
    accountId: ACCOUNT_ID,
    email: 'admin@stardust.com',
    password: 'secret-password',
  }

  beforeEach(() => {
    credentialsProvider = mock<AccountCredentialsProvider>()
    credentialsProvider.verify.mockImplementation()
    useCase = new VerifyAdminPasswordUseCase(credentialsProvider)
  })

  it('should accept the password of the session account', async () => {
    credentialsProvider.verify.mockResolvedValue(Id.create(ACCOUNT_ID))

    await expect(useCase.execute(request)).resolves.toBeUndefined()

    const [email, password] = credentialsProvider.verify.mock.calls[0]
    expect(email.value).toBe(request.email)
    expect(password.value).toBe(request.password)
  })

  it('should refuse a wrong password', async () => {
    credentialsProvider.verify.mockResolvedValue(null)

    await expect(useCase.execute(request)).rejects.toThrow(AdminPasswordDeniedError)
  })

  it('should refuse the password of another account', async () => {
    credentialsProvider.verify.mockResolvedValue(Id.create(OTHER_ACCOUNT_ID))

    await expect(useCase.execute(request)).rejects.toThrow(AdminPasswordDeniedError)
  })
})
