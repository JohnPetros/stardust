import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join, resolve } from 'node:path'

import { SeedAccountsFixture } from './SeedAccountsFixture'

const SERVER_DIRECTORY = resolve(__dirname, '../../../../server')
const START_TIMEOUT_IN_MILLISECONDS = 60_000
const POLL_INTERVAL_IN_MILLISECONDS = 200

export type ServerRules = 'staging' | 'production'

/**
 * Runs the real Server as another process, against the local database. The tool
 * does not import Server code.
 */
export class ServerFixture {
  private process: ChildProcess | null = null
  private log = ''
  baseUrl = ''

  constructor(private readonly rules: ServerRules = 'staging') {}

  async start(): Promise<void> {
    const port = await this.findFreePort()
    this.baseUrl = `http://127.0.0.1:${port}`
    this.process = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
      cwd: SERVER_DIRECTORY,
      env: {
        ...this.readTestingVariables(),
        ...process.env,
        MODE: 'test',
        PORT: String(port),
        STARDUST_ENVIRONMENT: this.rules,
        GOD_ACCOUNT_IDS: SeedAccountsFixture.admin().id,
      },
    })
    this.process.stdout?.on('data', (chunk) => this.keep(chunk))
    this.process.stderr?.on('data', (chunk) => this.keep(chunk))
    await this.waitUntilHealthy()
  }

  async stop(): Promise<void> {
    const server = this.process
    this.process = null
    if (!server || server.exitCode !== null) return

    await new Promise<void>((done) => {
      const force = setTimeout(() => server.kill('SIGKILL'), 5_000)
      server.once('exit', () => {
        clearTimeout(force)
        done()
      })
      server.kill('SIGTERM')
    })
  }

  // The same file that the Server tests read; the process environment wins over it.
  private readTestingVariables(): Record<string, string> {
    const path = join(SERVER_DIRECTORY, '.env.testing')
    if (!existsSync(path)) return {}

    const variables: Record<string, string> = {}
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      const match = /^\s*([A-Z0-9_]+)=(.*?)\s*$/.exec(line)
      if (match) variables[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }

    return variables
  }

  private keep(chunk: Buffer): void {
    this.log = `${this.log}${chunk}`.slice(-4_000)
  }

  private async waitUntilHealthy(): Promise<void> {
    const deadline = Date.now() + START_TIMEOUT_IN_MILLISECONDS

    while (Date.now() < deadline && this.process?.exitCode === null) {
      const isHealthy = await fetch(`${this.baseUrl}/live`)
        .then((response) => response.ok)
        .catch(() => false)
      if (isHealthy) return
      await new Promise((done) => setTimeout(done, POLL_INTERVAL_IN_MILLISECONDS))
    }

    await this.stop()
    throw new Error(`The Server did not start:\n${this.log}`)
  }

  private findFreePort(): Promise<number> {
    return new Promise((done, fail) => {
      const probe = createServer()
      probe.once('error', fail)
      probe.listen(0, '127.0.0.1', () => {
        const address = probe.address()
        const port = typeof address === 'object' && address ? address.port : 0
        probe.close(() => done(port))
      })
    })
  }
}
