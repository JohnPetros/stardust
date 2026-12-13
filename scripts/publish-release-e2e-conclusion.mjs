import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { clearsReleaseGate, validateResult } from './run-hermes-e2e-tester.mjs'

// The `crew-` marker is kept so the conclusion of a release PR opened before the move to
// Hermes is updated in place instead of duplicated.
export const CONCLUSION_MARKER = '<!-- crew-release-e2e-conclusion -->'
const BOT_LOGIN = 'github-actions[bot]'
const STAGING_URL = 'https://web-staging.stardust-app.com.br'
const PASSING_STATUSES = ['passou', 'não_aplicável']
const SUMMARY_LIMIT = 500
const REQUIREMENT_LINE_LIMIT = 300
const MAX_REQUIREMENT_LINES = 20
const MAX_COMMENT_CHARS = 60_000
const MAX_RESULT_DEPTH = 3

// Text that comes from Hermes or from GitHub is data: it cannot mention users, break
// the table, open links or inject HTML.
export function sanitizeText(text, maxLength = SUMMARY_LIMIT) {
  return String(text ?? '')
    .replaceAll('@', '@​')
    .replace(/[\r\n|`[\]<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

// Only a comment published by the Actions bot can be the one this job updates.
export function findConclusionComment(comments) {
  return (
    comments.find(
      (comment) =>
        comment.user?.login === BOT_LOGIN &&
        typeof comment.body === 'string' &&
        comment.body.includes(CONCLUSION_MARKER),
    ) ?? null
  )
}

function entryFor(manifest, milestone) {
  return {
    repository: manifest.repository,
    pull_request: manifest.pull_request,
    head_sha: manifest.head_sha,
    base_sha: manifest.base_sha,
    ...milestone,
  }
}

function evaluateMilestone(manifest, milestone, results) {
  const entry = entryFor(manifest, milestone)
  const base = {
    number: milestone.number,
    title: milestone.title,
    url: milestone.url,
    requirement_count: milestone.affected_requirements.length,
  }
  const result = results.find((item) => item?.milestone?.number === milestone.number)
  if (!result) {
    return {
      ...base,
      status: 'bloqueado',
      clears_gate: false,
      summary: 'Resultado ausente: o workflow não produziu o resultado deste milestone.',
      requirements: [],
    }
  }
  try {
    validateResult(result, entry)
  } catch {
    return {
      ...base,
      status: 'bloqueado',
      clears_gate: false,
      summary: 'Resultado inválido: o resultado deste milestone não segue o contrato.',
      requirements: [],
    }
  }
  return {
    ...base,
    status: result.status,
    clears_gate: clearsReleaseGate(result),
    summary: sanitizeText(result.summary),
    requirements: result.requirements.filter(
      (requirement) => !PASSING_STATUSES.includes(requirement.status),
    ),
  }
}

// The manifest can exist even though `prepare` failed afterwards, in a health wait.
function hasPrepareFailed(prepareResult) {
  return Boolean(prepareResult) && prepareResult !== 'success'
}

function prepareNotice(prepareResult) {
  return `> A preparação da validação terminou com o estado **${sanitizeText(prepareResult || 'desconhecido', 40)}**`
}

// A milestone missing from `results` (or with an invalid result) is `bloqueado` and
// never clears the gate. The conclusion fails unless `prepare` succeeded and every
// milestone clears the release gate: `passou`, `não_aplicável` or `bloqueado` with at
// least one verified requirement (see `clearsReleaseGate`). `blockedRequirementCount`
// counts the requirements that stayed blocked in the milestones that do clear it.
export function evaluateConclusion(manifest, results, { prepareResult } = {}) {
  const milestones = manifest.milestones.map((milestone) =>
    evaluateMilestone(manifest, milestone, results),
  )
  const blockedRequirementCount = milestones
    .filter((item) => item.clears_gate)
    .flatMap((item) => item.requirements)
    .filter((requirement) => requirement.status === 'bloqueado').length
  return {
    milestones,
    blockedRequirementCount,
    failed:
      hasPrepareFailed(prepareResult) || milestones.some((item) => !item.clears_gate),
  }
}

function requirementLine(requirement) {
  const cause = requirement.cause ? ` (${requirement.cause})` : ''
  const detail = sanitizeText(
    requirement.fix_suggestion ?? requirement.observed,
    REQUIREMENT_LINE_LIMIT,
  )
  return `- \`${sanitizeText(requirement.id, 60)}\` — **${requirement.status}**${cause}: ${detail}`
}

function requirementSection(milestones) {
  const blocks = []
  for (const milestone of milestones) {
    if (milestone.requirements.length === 0) continue
    const lines = milestone.requirements
      .slice(0, MAX_REQUIREMENT_LINES)
      .map(requirementLine)
    const hidden = milestone.requirements.length - lines.length
    if (hidden > 0)
      lines.push(`- … e mais ${hidden} requisito(s); veja o \`result.json\`.`)
    blocks.push(`**Milestone ${milestone.number}**\n\n${lines.join('\n')}`)
  }
  return blocks.length === 0
    ? ''
    : `\n### Requisitos que exigem atenção\n\n${blocks.join('\n\n')}\n`
}

function header({ headSha, runUrl }) {
  return [
    CONCLUSION_MARKER,
    '',
    '## Validação E2E da release pelo Hermes',
    '',
    `- Head SHA: \`${headSha}\``,
    `- Ambiente: \`${STAGING_URL}\``,
    '- Executor: agente `e2e-tester` do Hermes com navegador Chromium',
    ...(runUrl
      ? [`- Execução e resultados (artifacts por 14 dias): ${runUrl}`]
      : ['- Resultados: artifacts do GitHub Actions por 14 dias']),
    '',
  ]
}

export function buildConclusionComment(
  manifest,
  results,
  { runUrl, prepareResult } = {},
) {
  const { milestones, failed, blockedRequirementCount } = evaluateConclusion(
    manifest,
    results,
    { prepareResult },
  )
  const lines = header({ headSha: manifest.head_sha, runUrl })
  if (hasPrepareFailed(prepareResult)) lines.push(`${prepareNotice(prepareResult)}.`, '')
  if (milestones.length === 0) {
    lines.push(
      'Nenhum PRD afetado foi declarado no release PR. Nenhuma sessão de navegador foi iniciada.',
    )
  } else {
    lines.push(
      '| Milestone | Resultado | Requisitos | Resumo |',
      '| --- | --- | ---: | --- |',
    )
    for (const milestone of milestones) {
      lines.push(
        `| [Milestone ${milestone.number} — ${sanitizeText(milestone.title, 100)}](${milestone.url}) | ${milestone.status} | ${milestone.requirement_count} | ${milestone.summary} |`,
      )
    }
  }
  let body = lines.join('\n')
  const section = requirementSection(milestones)
  const blockedNotice =
    !failed && blockedRequirementCount > 0
      ? `\n\n${blockedRequirementCount} requisito(s) ficaram bloqueados (não verificados) e não reprovam a release: ao menos um requisito de cada milestone foi verificado.`
      : ''
  const verdict = `${blockedNotice}\n\nResultado geral: **${failed ? 'reprovado' : 'aprovado'}**.\n`
  if (body.length + section.length + verdict.length <= MAX_COMMENT_CHARS)
    body += `\n${section}`
  return `${body.trimEnd()}${verdict}`
}

// Used when the manifest never existed (the `prepare` job failed after the ancestry proof).
export function buildPrepareFailureComment({ headSha, runUrl, prepareResult }) {
  return [
    ...header({ headSha, runUrl }),
    `${prepareNotice(prepareResult)}: nenhum milestone foi testado.`,
    '',
    'Resultado geral: **reprovado**.',
    '',
  ].join('\n')
}

export function readResults(directory) {
  const results = []
  const walk = (current, depth) => {
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, entry.name)
      if (entry.isDirectory() && depth < MAX_RESULT_DEPTH) walk(path, depth + 1)
      else if (entry.isFile() && entry.name === 'result.json') {
        try {
          results.push(JSON.parse(readFileSync(path, 'utf8')))
        } catch {
          // An unreadable result is the same as a missing one.
        }
      }
    }
  }
  walk(directory, 0)
  return results
}

function github(path, { method = 'GET', body } = {}) {
  const args = ['api', path, '--method', method]
  if (body) args.push('--input', '-')
  const output = execFileSync('gh', args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  return output ? JSON.parse(output) : null
}

async function listComments(api, repository, pullNumber) {
  const comments = []
  for (let page = 1; ; page += 1) {
    const batch = await api(
      `repos/${repository}/issues/${pullNumber}/comments?per_page=100&page=${page}`,
    )
    comments.push(...batch)
    if (batch.length < 100) return comments
  }
}

// Creates the consolidated comment or updates the existing one. Returns whether the
// release E2E failed.
export async function publishConclusion({
  repository,
  pullNumber,
  body,
  failed,
  api = github,
  log = console.log,
}) {
  const existing = findConclusionComment(await listComments(api, repository, pullNumber))
  if (existing) {
    await api(`repos/${repository}/issues/comments/${existing.id}`, {
      method: 'PATCH',
      body: { body },
    })
    log('Updated the existing release E2E conclusion.')
  } else {
    await api(`repos/${repository}/issues/${pullNumber}/comments`, {
      method: 'POST',
      body: { body },
    })
    log('Published the release E2E conclusion.')
  }
  return failed
}

function readOption(argumentsList, name) {
  const index = argumentsList.indexOf(name)
  const value = index === -1 ? undefined : argumentsList[index + 1]
  if (!value || value.startsWith('--')) throw new Error(`Missing ${name}.`)
  return value
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2)
    const env = process.env
    let manifest = null
    try {
      manifest = JSON.parse(readFileSync(readOption(args, '--manifest'), 'utf8'))
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
    const runUrl = env.RUN_URL
    const repository = manifest?.repository ?? env.REPOSITORY
    const pullNumber = manifest?.pull_request ?? Number(env.PR_NUMBER)
    const prepareResult = env.PREPARE_RESULT
    const results = manifest ? readResults(readOption(args, '--results')) : []
    const body = manifest
      ? buildConclusionComment(manifest, results, { runUrl, prepareResult })
      : buildPrepareFailureComment({ headSha: env.HEAD_SHA, runUrl, prepareResult })
    const failed = manifest
      ? evaluateConclusion(manifest, results, { prepareResult }).failed
      : true
    await publishConclusion({ repository, pullNumber, body, failed })
    process.exitCode = failed ? 1 : 0
  } catch (error) {
    console.error(
      `Release E2E conclusion failed (${error?.name ?? 'Error'}); no private details are logged.`,
    )
    process.exitCode = 1
  }
}
