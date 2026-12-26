import { mock, type Mock } from 'ts-jest-mocker'

import { Id } from '#global/domain/structures/Id'
import { InvalidCredentialsError } from '../../domain/errors'
import type { AccountCredentialsProvider } from '../../interfaces'
import { VerifyAccountCredentialsUseCase } from '../VerifyAccountCredentialsUseCase'

const ACCOUNT_ID = '11111111-1111-4111-8111-111111111111'

describe('Verify Account Credentials Use Case', () => {
  let credentialsProvider: Mock<AccountCredentialsProvider>
  let useCase: VerifyAccountCredentialsUseCase

  const request = { email: 'admin@stardust.com', password: 'secret-password' }

  beforeEach(() => {
    credentialsProvider = mock<AccountCredentialsProvider>()
    credentialsProvider.verify.mockImplementation()
    useCase = new VerifyAccountCredentialsUseCase(credentialsProvider)
  })

  it('should return the account of the matching credentials', async () => {
    credentialsProvider.verify.mockResolvedValue(Id.create(ACCOUNT_ID))

    const response = await useCase.execute(request)

    expect(response).toEqual({ accountId: ACCOUNT_ID })
    const [email, password] = credentialsProvider.verify.mock.calls[0]
    expect(email.value).toBe(request.email)
    expect(password.value).toBe(request.password)
  })

  it('should refuse credentials that do not match', async () => {
    credentialsProvider.verify.mockResolvedValue(null)

    await expect(useCase.execute(request)).rejects.toThrow(InvalidCredentialsError)
  })
})
