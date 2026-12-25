import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { StoredCopy, StoredSession } from '@/types'
import { CopiesStorage } from '../CopiesStorage'
import { PlansStorage } from '../PlansStorage'
import { PrivateFile, PrivateRecords } from '../PrivateFile'
import { SessionsStorage } from '../SessionsStorage'

describe('Private storage', () => {
  let home: string

  const session: StoredSession = {
    code: 'code-1',
    email: 'admin@stardust.dev',
    accountId: 'account-1',
    expiresAt: '2030-01-01T00:00:00.000Z',
  }
  const createCopy = (
    id: string,
    createdAt = '2026-01-01T00:00:00.000Z',
  ): StoredCopy => ({
    id,
    environment: 'staging',
    starId: '34a9d6e5-9992-560d-95bb-bb1dd642b31b',
    label: { name: 'Variáveis', slug: 'variaveis' },
    status: 'saved',
    createdAt,
  })
  const FIRST = '00000000-0000-4000-8000-000000000001'
  const SECOND = '00000000-0000-4000-8000-000000000002'

  const readMode = async (path: string) => (await stat(path)).mode & 0o777

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'stardust-storage-test-'))
  })

  afterEach(async () => {
    await rm(home, { recursive: true, force: true })
  })

  it('should keep sessions in files that only the user can read', async () => {
    const folder = join(home, '.config/stardust')
    await mkdir(folder, { recursive: true })
    await chmod(folder, 0o755)
    const storage = new SessionsStorage(home)

    await storage.save('staging', session)
    await storage.save('local', { ...session, code: 'code-2' })

    expect(await readMode(folder)).toBe(0o700)
    expect(await readMode(join(folder, 'sessions.json'))).toBe(0o600)
    expect(await storage.find('staging')).toEqual(session)
    expect(await storage.find('production')).toBeNull()

    await storage.remove('staging')
    await storage.remove('production')

    expect(await storage.find('staging')).toBeNull()
    expect(await storage.find('local')).toMatchObject({ code: 'code-2' })
  })

  it('should tell an expired session from a valid one', () => {
    const moment = new Date(session.expiresAt)

    expect(SessionsStorage.isExpired(session, moment)).toBe(true)
    expect(SessionsStorage.isExpired(session, new Date(moment.getTime() - 1))).toBe(false)
  })

  it('should find, order and remove the records of an environment', async () => {
    const copies = new CopiesStorage(home)
    const older = createCopy(FIRST)
    const newer = createCopy(SECOND, '2026-02-01T00:00:00.000Z')

    const path = await copies.save(older)
    await copies.save(newer)
    await writeFile(join(path, '..', 'notes.txt'), 'not a record')

    expect(await readMode(path)).toBe(0o600)
    expect(await copies.list('staging')).toEqual([newer, older])
    expect(await copies.list('production')).toEqual([])
    expect(await copies.find(FIRST)).toEqual(older)
    expect(await copies.find('../sessions')).toBeNull()

    await copies.remove(older)

    expect(await copies.find(FIRST)).toBeNull()
  })

  it('should save a new pending plan of a preview', async () => {
    const plans = new PlansStorage(home)
    const plan = PlansStorage.createPlan('local', {
      operation: {
        type: 'star-rename',
        starId: FIRST,
        current: { name: 'Variáveis', slug: 'variaveis' },
        next: { name: 'Tipos', slug: 'tipos' },
      },
      isPasswordRequired: true,
    })

    await plans.save(plan)

    expect(plan).toMatchObject({ status: 'pending', isPasswordRequired: true })
    expect(await plans.find(plan.id)).toEqual(plan)
    expect(await plans.list('local')).toEqual([plan])
  })

  it('should refuse a record that is missing or of another environment', () => {
    const copy = createCopy(FIRST)

    expect(() => PrivateRecords.require(null, 'staging', 'cópia')).toThrow(
      'Não há cópia com esse identificador',
    )
    expect(() => PrivateRecords.require(copy, 'production', 'cópia')).toThrow(
      'Use --env staging',
    )
    expect(PrivateRecords.require(copy, 'staging', 'cópia')).toBe(copy)
  })

  it('should not accept an identifier that could leave the folder', async () => {
    const copies = new CopiesStorage(home)

    await expect(copies.save(createCopy('../escape'))).rejects.toThrow(
      'Identificador inválido',
    )
  })

  it.each([
    ['is not JSON', 'not json'],
    ['has another shape', '{"staging":{"code":1}}'],
  ])('should report and keep a file that %s', async (_, content) => {
    const path = join(home, '.config/stardust/sessions.json')
    await mkdir(join(home, '.config/stardust'), { recursive: true })
    await writeFile(path, content)
    const storage = new SessionsStorage(home)

    await expect(storage.save('staging', session)).rejects.toMatchObject({
      code: 'LOCAL_FILE',
    })
    expect(await readFile(path, 'utf8')).toBe(content)
  })

  it('should report a record saved under another identifier', async () => {
    const copies = new CopiesStorage(home)
    const path = await copies.save(createCopy(FIRST))
    await writeFile(path, JSON.stringify(createCopy(SECOND)))

    await expect(copies.find(FIRST)).rejects.toMatchObject({ code: 'LOCAL_FILE' })
  })

  it('should report a path that cannot be used', async () => {
    const file = join(home, 'file')
    await writeFile(file, '')
    const folder = join(home, 'folder')
    await mkdir(join(folder, 'inside'), { recursive: true })

    await expect(PrivateFile.write(join(file, 'a.json'), {})).rejects.toThrow(
      'Não foi possível gravar',
    )
    await expect(PrivateFile.read(folder, {} as never)).rejects.toThrow(
      'não pôde ser lido',
    )
    await expect(PrivateFile.list(file)).rejects.toThrow('Não foi possível ler a pasta')
    await expect(PrivateFile.remove(folder)).rejects.toThrow('Não foi possível apagar')
  })
})
