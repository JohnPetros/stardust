import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PATH = resolve(
  __dirname,
  '../../../../server/src/database/seeders/data/seed-accounts.json',
)

type SeedAccount = { id: string; email: string; password: string }

/** The public demo accounts that `db:seed` creates in the local database. */
export class SeedAccountsFixture {
  static explorer(): SeedAccount {
    return SeedAccountsFixture.read()[0]
  }

  static admin(): SeedAccount {
    return SeedAccountsFixture.read()[1]
  }

  private static read(): SeedAccount[] {
    return JSON.parse(readFileSync(PATH, 'utf8'))
  }
}
