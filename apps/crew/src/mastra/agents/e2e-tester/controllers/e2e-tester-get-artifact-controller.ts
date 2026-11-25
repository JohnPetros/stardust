import { AppError } from '@/errors/app-error'
import { registerApiRoute } from '@mastra/core/server'

import type { App } from '@/app'
import { E2E_TESTER_AGENT } from '@/mastra/agents/e2e-tester/constants/e2e-tester-agent'
import { AgentApiKeyMiddleware } from '@/middlewares/agent-api-key-middleware'
import { ErrorMiddleware } from '@/middlewares/error-middleware'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/zip': 'zip',
}

export class E2eTesterGetArtifactController {
  constructor(private readonly app: App) {}

  route() {
    return registerApiRoute('/e2e-tester/v1/runs/:runId/artifacts/:artifactId', {
      method: 'GET',
      middleware: [
        new ErrorMiddleware().handle,
        new AgentApiKeyMiddleware(E2E_TESTER_AGENT).handle,
      ],
      handler: async (c) => {
        const runId = c.req.param('runId')
        const artifactId = c.req.param('artifactId')

        if (!UUID_PATTERN.test(runId)) {
          throw new AppError('Execução não encontrada.', 'Execução não encontrada', {
            code: 'run_not_found',
          })
        }

        if (!UUID_PATTERN.test(artifactId)) {
          throw new AppError('Artifact não encontrado.', 'Artifact não encontrado', {
            code: 'artifact_not_found',
          })
        }

        const artifact = await this.app.getRunArtifact(
          E2E_TESTER_AGENT,
          runId,
          artifactId,
        )
        const extension = EXTENSION_BY_CONTENT_TYPE[artifact.contentType] ?? 'bin'

        return new Response(new Uint8Array(artifact.data), {
          status: 200,
          headers: {
            'Content-Type': artifact.contentType,
            'Content-Length': String(artifact.data.byteLength),
            'Content-Disposition': `attachment; filename="${artifact.id}.${extension}"`,
            'Cache-Control': 'no-store',
          },
        })
      },
    })
  }
}
