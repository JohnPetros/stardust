import { z } from 'zod'

import {
  MAX_PRD_CHARS,
  MAX_TRUSTED_INSTRUCTIONS_CHARS,
} from '@/mastra/agents/e2e-tester/constants/e2e-tester-limits'

const SHA_PATTERN = /^[0-9a-f]{40}$/
const PRD_PATH_PATTERN = /^documentation\/prds\/[a-z0-9/-]+-prd\.md$/
const PRD_URL_PREFIX = 'https://github.com/JohnPetros/stardust/blob/'

export const requirementIdSchema = z.string().regex(/^RP-[A-Za-z0-9._-]+$/)

export const e2eTestInputSchema = z
  .object({
    repository: z.literal('JohnPetros/stardust'),
    release_pull_number: z.number().int().positive(),
    head_sha: z.string().regex(SHA_PATTERN),
    base_sha: z.string().regex(SHA_PATTERN),
    environment: z.literal('staging'),
    milestone: z
      .object({
        number: z.number().int().positive(),
        title: z.string().min(1).max(200),
        prd_path: z.string().regex(PRD_PATH_PATTERN),
        prd_url: z
          .url({ protocol: /^https$/ })
          .refine((url) => url.startsWith(PRD_URL_PREFIX), {
            message: `prd_url must start with ${PRD_URL_PREFIX}`,
          }),
      })
      .strict(),
    affected_requirements: z
      .array(requirementIdSchema)
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'affected_requirements must be unique',
      }),
    prd_markdown: z.string().min(1).max(MAX_PRD_CHARS),
    trusted_instructions: z.string().min(1).max(MAX_TRUSTED_INSTRUCTIONS_CHARS),
  })
  .strict()
