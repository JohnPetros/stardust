import { z } from 'zod'

import {
  caseFailureSchema,
  failureCauseSchema,
  verdictStatusSchema,
} from '@/mastra/agents/e2e-tester/schemas/case-result-schema'
import { requirementIdSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-input-schema'

type VerdictStatus = z.infer<typeof verdictStatusSchema>

export function aggregateStatuses(statuses: VerdictStatus[]): VerdictStatus {
  if (statuses.includes('falhou')) return 'falhou'
  if (statuses.includes('bloqueado')) return 'bloqueado'
  if (statuses.length > 0 && statuses.every((status) => status === 'não_aplicável')) {
    return 'não_aplicável'
  }

  return 'passou'
}

const artifactSchema = z
  .object({
    id: z.uuid(),
    kind: z.enum(['screenshot', 'trace']),
    content_type: z.enum(['image/png', 'image/jpeg', 'application/zip']),
    bytes: z.number().int().positive(),
  })
  .strict()

const requirementSchema = z
  .object({
    id: requirementIdSchema,
    status: verdictStatusSchema,
    expected: z.string().max(4000),
    observed: z.string().max(4000),
    evidence: z.array(z.string().max(500)).max(20),
    cause: failureCauseSchema.optional(),
    fix_suggestion: z.string().max(500).optional(),
  })
  .strict()

const caseSchema = z
  .object({
    id: z.string().regex(/^CT-\d{2}$/),
    title: z.string().max(200),
    requirements: z.array(requirementIdSchema),
    auth: z.enum(['explorer', 'anonymous']),
    status: verdictStatusSchema,
    summary: z.string().max(1000),
    failure: caseFailureSchema.optional(),
    artifacts: z.array(artifactSchema).max(10),
  })
  .strict()

export const e2eTestOutputSchema = z
  .object({
    milestone: z
      .object({
        number: z.number().int().positive(),
        title: z.string().min(1).max(200),
      })
      .strict(),
    prd_url: z.url(),
    head_sha: z.string().regex(/^[0-9a-f]{40}$/),
    environment: z.literal('staging'),
    status: verdictStatusSchema,
    summary: z.string().min(1).max(2000),
    limitations: z.array(z.string().max(500)).max(50),
    requirements: z.array(requirementSchema).min(1).max(100),
    cases: z.array(caseSchema).max(15),
  })
  .strict()
  .superRefine((output, context) => {
    const ids = output.requirements.map((requirement) => requirement.id)

    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['requirements'],
        message: 'requirement ids must be unique',
      })
    }

    output.requirements.forEach((requirement, index) => {
      const path = ['requirements', index]
      const { status } = requirement

      if (
        (status === 'passou' || status === 'falhou') &&
        requirement.evidence.length === 0
      ) {
        context.addIssue({
          code: 'custom',
          path: [...path, 'evidence'],
          message: 'evidence is required for passou and falhou',
        })
      }

      if (
        (status === 'falhou' || status === 'bloqueado') &&
        (!requirement.cause || !requirement.fix_suggestion)
      ) {
        context.addIssue({
          code: 'custom',
          path,
          message: 'cause and fix_suggestion are required for falhou and bloqueado',
        })
      }

      if (status === 'não_aplicável' && requirement.observed.trim().length === 0) {
        context.addIssue({
          code: 'custom',
          path: [...path, 'observed'],
          message: 'observed must state the reason for não_aplicável',
        })
      }
    })

    output.cases.forEach((testCase, index) => {
      const needsFailure = testCase.status === 'falhou' || testCase.status === 'bloqueado'

      if (needsFailure !== Boolean(testCase.failure)) {
        context.addIssue({
          code: 'custom',
          path: ['cases', index, 'failure'],
          message:
            'failure is required for falhou and bloqueado, and forbidden otherwise',
        })
      }
    })

    const expectedStatus = aggregateStatuses(
      output.requirements.map((requirement) => requirement.status),
    )

    if (output.status !== expectedStatus) {
      context.addIssue({
        code: 'custom',
        path: ['status'],
        message: `status must be ${expectedStatus} for the requirement verdicts`,
      })
    }
  })
