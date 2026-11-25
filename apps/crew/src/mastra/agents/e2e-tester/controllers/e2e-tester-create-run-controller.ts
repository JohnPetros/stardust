import { AppError } from '@/errors/app-error'
import { registerApiRoute } from '@mastra/core/server'

import type { App } from '@/app'
import { E2E_TESTER_AGENT } from '@/mastra/agents/e2e-tester/constants/e2e-tester-agent'
import { e2eTestInputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-input-schema'
import { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'
import { AgentApiKeyMiddleware } from '@/middlewares/agent-api-key-middleware'
import { ErrorMiddleware } from '@/middlewares/error-middleware'

export class E2eTesterCreateRunController {
  constructor(private readonly app: App) {}

  route() {
    return registerApiRoute('/e2e-tester/v1/runs', {
      method: 'POST',
      middleware: [
        new ErrorMiddleware().handle,
        new AgentApiKeyMiddleware(E2E_TESTER_AGENT).handle,
      ],
      handler: async (c) => {
        const idempotencyKey = c.req.header('Idempotency-Key')?.trim()

        if (!idempotencyKey) {
          throw new AppError(
            'O cabeçalho Idempotency-Key é obrigatório.',
            'Requisição inválida',
            { code: 'missing_idempotency_key' },
          )
        }

        const body: unknown = await c.req.json().catch(() => undefined)
        const parsedInput = e2eTestInputSchema.safeParse(body)

        if (!parsedInput.success) {
          const fields = [
            ...new Set(
              parsedInput.error.issues.map((issue) => issue.path.join('.') || 'body'),
            ),
          ]

          throw new AppError(
            `Entrada inválida: ${fields.join(', ')}.`,
            'Requisição inválida',
            { code: 'invalid_input' },
          )
        }

        const input = parsedInput.data
        const run = await this.app.createRun({
          agent: E2E_TESTER_AGENT,
          workflowId: 'e2e-test',
          idempotencyKey,
          input,
          subject: {
            key: `${input.repository}#${input.release_pull_number}:milestone:${input.milestone.number}`,
            revision: input.head_sha,
          },
          outputSchema: e2eTestOutputSchema,
        })

        return c.json({ run_id: run.id, status: run.status }, 202)
      },
    })
  }
}
