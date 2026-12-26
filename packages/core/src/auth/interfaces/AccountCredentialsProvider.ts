import type { Email } from '#global/domain/structures/Email'
import type { Id } from '#global/domain/structures/Id'
import type { Password } from '../domain/structures/Password'

export interface AccountCredentialsProvider {
  // Null means that the email or the password does not match. A failure of the
  // authentication service throws, so it is never taken for a wrong password.
  verify(email: Email, password: Password): Promise<Id | null>
}
