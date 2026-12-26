import type { SupabaseClient } from '@supabase/supabase-js'

import type { AccountCredentialsProvider } from '@stardust/core/auth/interfaces'
import type { Password } from '@stardust/core/auth/structures'
import { AppError } from '@stardust/core/global/errors'
import { type Email, Id } from '@stardust/core/global/structures'

// Answers that mean the account cannot prove who it is. Anything else is a failure of
// the service.
const DENIED_CODES = ['invalid_credentials', 'email_not_confirmed', 'user_banned']

export class SupabaseAccountCredentialsProvider implements AccountCredentialsProvider {
  constructor(private readonly supabase: SupabaseClient) {}

  async verify(email: Email, password: Password): Promise<Id | null> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email.value,
      password: password.value,
    })

    if (error) {
      if (DENIED_CODES.includes(String(error.code))) return null
      throw new AppError('Não foi possível conferir a senha. Tente novamente mais tarde')
    }

    await this.closeOpenedAccess()

    return Id.create(data.user.id)
  }

  // Only the access opened above: the global scope would sign the account out of the
  // Web and of the Studio.
  private async closeOpenedAccess(): Promise<void> {
    const { error } = await this.supabase.auth.signOut({ scope: 'local' })

    if (error)
      throw new AppError('Não foi possível encerrar o acesso usado para conferir a senha')
  }
}
