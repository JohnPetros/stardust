import { PassThrough } from 'node:stream'

import { CliError } from '@/errors'
import type { StoredPlan } from '@/types'
import { NodePrompt } from '../NodePrompt'
import { describePlan, Output, quoteContent } from '../Output'

describe('Terminal', () => {
  const createStreams = () => {
    const input = Object.assign(new PassThrough(), { isTTY: true })
    const output = new PassThrough()
    let written = ''
    output.on('data', (chunk) => {
      written += chunk
    })

    return { input, output, read: () => written }
  }

  describe('prompt', () => {
    it('should not show a password while it is typed', async () => {
      const { input, output, read } = createStreams()
      const answer = new NodePrompt(input, output).askSecret('Senha: ')

      input.write('secret value\r')

      expect(await answer).toBe('secret value')
      expect(read()).toContain('Senha: ')
      expect(read()).not.toContain('secret value')
    })

    it('should return what was typed for a plain question', async () => {
      const { input, output } = createStreams()
      const prompt = new NodePrompt(input, output)
      const answer = prompt.ask('E-mail: ')

      input.write('admin@stardust.dev\r')

      expect(prompt.isInteractive).toBe(true)
      expect(await answer).toBe('admin@stardust.dev')
    })

    it.each([
      ['Ctrl+C', '\u0003'],
      ['Ctrl+D', '\u0004'],
    ])('should return nothing when cancelled with %s', async (_, key) => {
      const { input, output } = createStreams()
      const answer = new NodePrompt(input, output).askSecret('Senha: ')

      input.write(key)

      expect(await answer).toBeNull()
    })
  })

  describe('output', () => {
    const plan: StoredPlan = {
      id: 'plan-1',
      environment: 'staging',
      operation: {
        type: 'star-rename',
        starId: 'star-1',
        current: { name: 'Antes', slug: 'antes' },
        next: { name: 'Depois\u001b[31m', slug: 'depois' },
      },
      isPasswordRequired: false,
      status: 'applied',
      createdAt: '2026-01-01',
      appliedAt: '2026-01-02',
    }

    const createOutput = (isJson: boolean) => {
      const out = createStreams()
      const error = createStreams()
      const output = new Output({ out: out.output, error: error.output }, isJson)

      return { output, out: out.read, error: error.read }
    }

    it('should show control characters instead of sending them to the terminal', () => {
      const description = describePlan(plan)

      expect(description).toContain('Depois\\u001b[31m')
      expect(description).not.toContain('\u001b')
      expect(description).toContain('Aplicado em: 2026-01-02')
      expect(quoteContent('a "b"\n')).toBe('"a \\"b\\"\\u000a"')
    })

    it('should write results as text and notices to the error output', () => {
      const { output, out, error } = createOutput(false)

      output.printResult('linha 1\nlinha\u00072', {})
      output.printNotice('aviso')
      output.printFailure(new CliError('REFUSED', 'recusado'), 'local')
      output.printFailure(new CliError('REFUSED', 'sem ambiente'))

      expect(out()).toBe('linha 1\nlinha\\u00072\n')
      expect(error()).toBe('aviso\nErro (local): recusado\nErro: sem ambiente\n')
    })

    it('should write results and failures as JSON', () => {
      const { output, out, error } = createOutput(true)

      output.printResult('ignored', { name: 'a\u202eb' })
      output.printFailure(new CliError('REFUSED', 'recusado'), 'local')

      expect(out()).not.toContain('\u202e')
      expect(JSON.parse(out())).toEqual({ name: 'a\u202eb' })
      expect(JSON.parse(error())).toEqual({
        environment: 'local',
        error: { code: 'REFUSED', message: 'recusado' },
      })
    })
  })
})
