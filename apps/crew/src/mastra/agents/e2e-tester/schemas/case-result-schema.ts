import { z } from 'zod'

export const verdictStatusSchema = z.enum([
  'passou',
  'não_aplicável',
  'falhou',
  'bloqueado',
])

export const failureCauseSchema = z.enum([
  'defeito_da_aplicacao',
  'problema_de_teste_ou_ambiente',
  'requisito_ambiguo',
])

export const caseFailureSchema = z
  .object({
    cause: failureCauseSchema,
    fix_suggestion: z.string().max(500),
  })
  .strict()

export const caseResultSchema = z
  .object({
    status: verdictStatusSchema,
    summary: z.string().max(1000),
    observed: z.string().max(4000),
    evidence: z.array(z.string().max(500)).max(20),
    failure: caseFailureSchema.optional(),
  })
  .strict()
  .superRefine((result, context) => {
    const needsFailure = result.status === 'falhou' || result.status === 'bloqueado'

    if (needsFailure && !result.failure) {
      context.addIssue({
        code: 'custom',
        path: ['failure'],
        message: 'failure is required for falhou and bloqueado',
      })
    }

    if (!needsFailure && result.failure) {
      context.addIssue({
        code: 'custom',
        path: ['failure'],
        message: 'failure is forbidden for passou and não_aplicável',
      })
    }
  })
