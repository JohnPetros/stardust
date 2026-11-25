import { readdir, readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'

import { zipSync } from 'fflate'

import { env } from '@/env'
import { EXPLORER_EMAIL } from '@/mastra/agents/e2e-tester/constants/staging-target'

const SENSITIVE_KEYS = new Set([
  'extraHTTPHeaders',
  'httpCredentials',
  'storageState',
  'cookies',
  'headers',
  'requestHeaders',
  'responseHeaders',
])
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const JWT_PATTERN = /eyJ[\w-]+\.[\w-]+\.[\w-]+/
const AUTH_HEADER_PATTERN = /(?:authorization|set-cookie|cookie)\s*:/i

export type TraceSanitizerInput = {
  traceDirectory: string
  secretValues: string[]
}

export type TraceSanitizerResult =
  | { status: 'sanitized'; zip: Buffer }
  | { status: 'rejected'; reason: string }

type TraceSanitizerDependencies = {
  password?: string
  email?: string
}

class RejectedTrace extends Error {}

export class TraceSanitizer {
  private readonly password: string | undefined
  private readonly email: string

  constructor(dependencies: TraceSanitizerDependencies = {}) {
    this.password = dependencies.password ?? env.CREW_E2E_EXPLORER_PASSWORD
    this.email = dependencies.email ?? EXPLORER_EMAIL
  }

  async sanitize(input: TraceSanitizerInput): Promise<TraceSanitizerResult> {
    try {
      const entries = await readdir(input.traceDirectory, { withFileTypes: true })
      const traceFiles = entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.trace'))
        .map((entry) => entry.name)

      if (traceFiles.length === 0) return this.reject('trace_missing')

      const files: Record<string, Uint8Array> = {}
      const traceTexts: string[] = []

      for (const name of traceFiles) {
        const source = await readFile(join(input.traceDirectory, name), 'utf8')
        const text = this.sanitizeTraceText(source)

        traceTexts.push(text)
        files[name] = new TextEncoder().encode(text)
      }

      const referencedText = traceTexts.join('\n')
      const resources = await this.readReferencedResources(
        input.traceDirectory,
        referencedText,
      )

      Object.assign(files, resources.files)

      const needles = this.buildNeedles(input.secretValues)
      const scannedTexts = [...traceTexts, ...resources.scannableTexts]

      if (scannedTexts.some((text) => this.containsSecret(text, needles))) {
        return this.reject('secret_detected')
      }

      return { status: 'sanitized', zip: Buffer.from(zipSync(files)) }
    } catch (error) {
      return this.reject(
        error instanceof RejectedTrace ? error.message : 'sanitization_failed',
      )
    }
  }

  private sanitizeTraceText(source: string): string {
    const lines: string[] = []

    for (const line of source.split('\n')) {
      if (line.trim().length === 0) continue

      let event: unknown
      try {
        event = JSON.parse(line)
      } catch {
        throw new RejectedTrace('trace_corrupted')
      }

      lines.push(JSON.stringify(this.stripSensitiveKeys(event)))
    }

    return `${lines.join('\n')}\n`
  }

  private stripSensitiveKeys(node: unknown): unknown {
    if (Array.isArray(node)) return node.map((item) => this.stripSensitiveKeys(item))

    if (node && typeof node === 'object') {
      const result: Record<string, unknown> = {}

      for (const [key, value] of Object.entries(node)) {
        if (SENSITIVE_KEYS.has(key)) continue
        result[key] = this.stripSensitiveKeys(value)
      }

      return result
    }

    return node
  }

  private async readReferencedResources(
    traceDirectory: string,
    referencedText: string,
  ): Promise<{ files: Record<string, Uint8Array>; scannableTexts: string[] }> {
    const files: Record<string, Uint8Array> = {}
    const scannableTexts: string[] = []
    const resourcesDirectory = join(traceDirectory, 'resources')
    const entries = await readdir(resourcesDirectory, { withFileTypes: true }).catch(
      () => [],
    )

    for (const entry of entries) {
      if (!entry.isFile() || !referencedText.includes(entry.name)) continue

      const data = await readFile(join(resourcesDirectory, entry.name))

      files[`resources/${basename(entry.name)}`] = new Uint8Array(data)

      if (!IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
        scannableTexts.push(data.toString('utf8'))
      }
    }

    return { files, scannableTexts }
  }

  private buildNeedles(secretValues: string[]): string[] {
    const secrets = [...secretValues, this.email]
    if (this.password) secrets.push(this.password)

    const needles = new Set<string>()

    for (const secret of secrets) {
      if (!secret) continue

      needles.add(secret)
      needles.add(JSON.stringify(secret).slice(1, -1))
      needles.add(encodeURIComponent(secret))
    }

    return [...needles].filter((needle) => needle.length > 0)
  }

  private containsSecret(text: string, needles: string[]): boolean {
    return (
      needles.some((needle) => text.includes(needle)) ||
      JWT_PATTERN.test(text) ||
      AUTH_HEADER_PATTERN.test(text)
    )
  }

  private reject(reason: string): TraceSanitizerResult {
    return { status: 'rejected', reason }
  }
}
