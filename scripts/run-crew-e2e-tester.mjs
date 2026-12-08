import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const ENVIRONMENT = 'staging'
const MAX_PRD_CHARS = 200_000
const MAX_TRUSTED_INSTRUCTIONS_CHARS = 100_000
const MAX_AFFECTED_REQUIREMENTS = 100
const MAX_ARTIFACT_BYTES = 20_971_520
const POLL_INTERVAL_MS = 10_000
// Crew stops a run after 75 minutes; the caller waits 80 before giving up.
const POLL_ATTEMPTS = 480
const REQUEST_TIMEOUT_MS = 30_000
const REQUEST_ATTEMPTS = 3
// The runner kills the job a few seconds after SIGINT/SIGTERM.
const EXIT_STOP_TIMEOUT_MS = 5_000
const RETRY_PAUSE_MS = 5_000
const STATUSES = ['passou', 'não_aplicável', 'falhou', 'bloqueado']
const CAUSES = [
  'defeito_da_aplicacao',
  'problema_de_teste_ou_ambiente',
  'requisito_ambiguo',
]
const ARTIFACT_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/zip': 'zip',
}
const ARTIFACT_KINDS = {
  screenshot: ['image/png', 'image/jpeg'],
  trace: ['application/zip'],
}
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const SHA = /^[0-9a-f]{40}$/
const REQUIREMENT = /^RP-[A-Za-z0-9._-]+$/
const CASE_ID = /^CT-\d{2}$/
// An aborted signal ends the pause at once, so the exit trap reaches the stop in time.
const sleep = (milliseconds, signal) =>
  delay(milliseconds, undefined, { signal }).catch((error) => {
    if (error?.name !== 'AbortError') throw error
  })

export class CrewE2eError extends Error {}

function oneLine(text, maxLength) {
  return String(text)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function buildIdempotencyKey(entry, runAttempt) {
  return `${entry.repository}:release:${entry.pull_request}:${entry.head_sha}:milestone:${entry.number}:attempt:${runAttempt}`
}

// Joins the manifest header with one of its milestones. This is what every other
// function of this script calls the manifest entry.
export function resolveManifestEntry(manifest, milestoneNumber) {
  const milestone = manifest?.milestones?.find((item) => item.number === milestoneNumber)
  if (!milestone) {
    throw new CrewE2eError(`O milestone ${milestoneNumber} não consta do manifest.`)
  }
  return {
    repository: manifest.repository,
    pull_request: manifest.pull_request,
    head_sha: manifest.head_sha,
    base_sha: manifest.base_sha,
    ...milestone,
  }
}

export function buildRunInput(entry, { agentsMarkdown, prdMarkdown }) {
  if (typeof agentsMarkdown !== 'string' || agentsMarkdown.trim().length === 0) {
    throw new CrewE2eError('O AGENTS.md do SHA base está vazio ou ausente.')
  }
  if (agentsMarkdown.length > MAX_TRUSTED_INSTRUCTIONS_CHARS) {
    throw new CrewE2eError(
      `O AGENTS.md do SHA base excede ${MAX_TRUSTED_INSTRUCTIONS_CHARS} caracteres.`,
    )
  }
  if (typeof prdMarkdown !== 'string' || prdMarkdown.trim().length === 0) {
    throw new CrewE2eError('O PRD do SHA head está vazio ou ausente.')
  }
  if (prdMarkdown.length > MAX_PRD_CHARS) {
    throw new CrewE2eError(`O PRD do SHA head excede ${MAX_PRD_CHARS} caracteres.`)
  }
  return {
    repository: entry.repository,
    release_pull_number: entry.pull_request,
    head_sha: entry.head_sha,
    base_sha: entry.base_sha,
    environment: ENVIRONMENT,
    milestone: {
      number: entry.number,
      title: entry.title,
      prd_path: entry.prd_path,
      prd_url: entry.prd_url,
    },
    affected_requirements: entry.affected_requirements,
    prd_markdown: prdMarkdown,
    trusted_instructions: agentsMarkdown,
  }
}

// A milestone the run could not conclude. It satisfies the output contract so the
// conclusion job treats it like any other result.
export function buildBlockedResult(entry, reason) {
  const text = oneLine(reason, 500)
  return {
    milestone: { number: entry.number, title: entry.title },
    prd_url: entry.prd_url,
    head_sha: entry.head_sha,
    environment: ENVIRONMENT,
    status: 'bloqueado',
    summary: `Milestone bloqueado: ${text}`,
    limitations: [text],
    requirements: entry.affected_requirements.map((id) => ({
      id,
      status: 'bloqueado',
      expected: 'Requisito não avaliado.',
      observed: text,
      evidence: [],
      cause: 'problema_de_teste_ou_ambiente',
      fix_suggestion: 'Verifique o Crew e o staging e execute o workflow novamente.',
    })),
    cases: [],
  }
}

function aggregateStatus(statuses) {
  if (statuses.includes('falhou')) return 'falhou'
  if (statuses.includes('bloqueado')) return 'bloqueado'
  if (statuses.every((status) => status === 'não_aplicável')) return 'não_aplicável'
  return 'passou'
}

/**
 * Whether a milestone result clears the release gate. A `falhou` result never does, and
 * neither does a `bloqueado` one that carries a `falhou` requirement.
 * Requirements the agent could not exercise (`bloqueado`) do not fail the release as
 * long as at least one requirement of the milestone was actually verified (`passou`):
 * a milestone where nothing was verified is also how a broken run looks (Crew down,
 * timeout, login failure, missing or invalid output), and that must still fail.
 */
export function clearsReleaseGate(result) {
  if (['passou', 'não_aplicável'].includes(result.status)) return true
  if (result.status !== 'bloqueado') return false
  if (result.requirements.some((requirement) => requirement.status === 'falhou'))
    return false
  return result.requirements.some((requirement) => requirement.status === 'passou')
}

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value, max, min = 0) =>
  typeof value === 'string' && value.length >= min && value.length <= max
const hasExactKeys = (value, required, optional = []) =>
  isObject(value) &&
  required.every((key) => Object.hasOwn(value, key)) &&
  Object.keys(value).every((key) => required.includes(key) || optional.includes(key))

function checkRequirement(requirement) {
  if (
    !hasExactKeys(
      requirement,
      ['id', 'status', 'expected', 'observed', 'evidence'],
      ['cause', 'fix_suggestion'],
    )
  )
    return 'requisito com formato inválido'
  if (!REQUIREMENT.test(requirement.id)) return 'id de requisito inválido'
  if (!STATUSES.includes(requirement.status)) return 'status de requisito inválido'
  if (!isText(requirement.expected, 4000) || !isText(requirement.observed, 4000))
    return 'texto de requisito inválido'
  if (
    !Array.isArray(requirement.evidence) ||
    requirement.evidence.length > 20 ||
    !requirement.evidence.every((item) => isText(item, 500))
  )
    return 'evidências de requisito inválidas'
  if (requirement.cause !== undefined && !CAUSES.includes(requirement.cause))
    return 'causa de requisito inválida'
  if (
    requirement.fix_suggestion !== undefined &&
    !isText(requirement.fix_suggestion, 500)
  )
    return 'sugestão de requisito inválida'
  if (
    ['passou', 'falhou'].includes(requirement.status) &&
    requirement.evidence.length === 0
  )
    return `requisito ${requirement.status} sem evidência`
  if (
    ['falhou', 'bloqueado'].includes(requirement.status) &&
    (requirement.cause === undefined || !requirement.fix_suggestion)
  )
    return `requisito ${requirement.status} sem causa ou sugestão`
  if (requirement.status === 'não_aplicável' && requirement.observed.length === 0)
    return 'requisito não_aplicável sem motivo'
  return null
}

function checkArtifact(artifact) {
  if (!hasExactKeys(artifact, ['id', 'kind', 'content_type', 'bytes']))
    return 'artifact com formato inválido'
  if (typeof artifact.id !== 'string' || !UUID.test(artifact.id))
    return 'id de artifact inválido'
  if (!Object.hasOwn(ARTIFACT_KINDS, artifact.kind)) return 'tipo de artifact inválido'
  if (!ARTIFACT_KINDS[artifact.kind].includes(artifact.content_type))
    return 'content_type de artifact inválido'
  if (
    !Number.isInteger(artifact.bytes) ||
    artifact.bytes <= 0 ||
    artifact.bytes > MAX_ARTIFACT_BYTES
  )
    return 'tamanho de artifact inválido'
  return null
}

function checkCase(testCase, affected) {
  if (
    !hasExactKeys(
      testCase,
      ['id', 'title', 'requirements', 'auth', 'status', 'summary', 'artifacts'],
      ['failure'],
    )
  )
    return 'caso com formato inválido'
  if (!CASE_ID.test(testCase.id)) return 'id de caso inválido'
  if (!isText(testCase.title, 200, 1)) return 'título de caso inválido'
  if (
    !Array.isArray(testCase.requirements) ||
    testCase.requirements.length === 0 ||
    !testCase.requirements.every((id) => affected.has(id))
  )
    return 'caso cita requisito fora do conjunto afetado'
  if (!['explorer', 'anonymous'].includes(testCase.auth)) return 'auth de caso inválido'
  if (!STATUSES.includes(testCase.status)) return 'status de caso inválido'
  if (!isText(testCase.summary, 1000)) return 'resumo de caso inválido'
  const needsFailure = ['falhou', 'bloqueado'].includes(testCase.status)
  if (needsFailure !== (testCase.failure !== undefined))
    return 'falha de caso inconsistente com o status'
  if (
    needsFailure &&
    (!hasExactKeys(testCase.failure, ['cause', 'fix_suggestion']) ||
      !CAUSES.includes(testCase.failure.cause) ||
      !isText(testCase.failure.fix_suggestion, 500, 1))
  )
    return 'falha de caso inválida'
  if (!Array.isArray(testCase.artifacts) || testCase.artifacts.length > 10)
    return 'artifacts de caso inválidos'
  for (const artifact of testCase.artifacts) {
    const problem = checkArtifact(artifact)
    if (problem) return problem
  }
  return null
}

// Hand-written mirror of the Crew `e2eTestOutputSchema` and its consistency rules, so the
// caller needs no dependencies. Messages name the violated rule, never the offending value.
export function validateResult(output, entry) {
  const fail = (rule) => {
    throw new CrewE2eError(`Saída do Crew inválida: ${rule}.`)
  }
  if (
    !hasExactKeys(output, [
      'milestone',
      'prd_url',
      'head_sha',
      'environment',
      'status',
      'summary',
      'limitations',
      'requirements',
      'cases',
    ])
  )
    fail('formato do objeto')
  if (
    !hasExactKeys(output.milestone, ['number', 'title']) ||
    !isText(output.milestone.title, 200, 1)
  )
    fail('milestone')
  if (output.milestone.number !== entry.number) fail('milestone divergente do manifest')
  if (output.prd_url !== entry.prd_url) fail('prd_url divergente do manifest')
  if (
    typeof output.head_sha !== 'string' ||
    !SHA.test(output.head_sha) ||
    output.head_sha !== entry.head_sha
  )
    fail('head_sha divergente do manifest')
  if (output.environment !== ENVIRONMENT) fail('ambiente')
  if (!STATUSES.includes(output.status)) fail('status do milestone')
  if (!isText(output.summary, 2000)) fail('resumo')
  if (
    !Array.isArray(output.limitations) ||
    output.limitations.length > 50 ||
    !output.limitations.every((item) => isText(item, 500))
  )
    fail('limitações')
  if (
    !Array.isArray(output.requirements) ||
    output.requirements.length < 1 ||
    output.requirements.length > MAX_AFFECTED_REQUIREMENTS
  )
    fail('lista de requisitos')
  for (const requirement of output.requirements) {
    const problem = checkRequirement(requirement)
    if (problem) fail(problem)
  }
  const ids = output.requirements.map((requirement) => requirement.id)
  const expectedIds = [...entry.affected_requirements].sort()
  if (
    new Set(ids).size !== ids.length ||
    JSON.stringify([...ids].sort()) !== JSON.stringify(expectedIds)
  )
    fail('cobertura de requisitos diferente do conjunto afetado')
  if (!Array.isArray(output.cases) || output.cases.length > 15) fail('lista de casos')
  const affected = new Set(entry.affected_requirements)
  for (const testCase of output.cases) {
    const problem = checkCase(testCase, affected)
    if (problem) fail(problem)
  }
  if (new Set(output.cases.map((testCase) => testCase.id)).size !== output.cases.length)
    fail('ids de caso repetidos')
  if (output.status !== aggregateStatus(output.requirements.map((item) => item.status)))
    fail('status do milestone inconsistente com os requisitos')
  return output
}

function parseCrewUrl(rawUrl) {
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    throw new CrewE2eError('CREW_API_URL não é uma URL válida.')
  }
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    !(url.protocol === 'https:' || (url.protocol === 'http:' && isLocal)) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new CrewE2eError(
      'CREW_API_URL deve ser uma URL base HTTPS sem credenciais, query ou fragmento.',
    )
  }
  return `${url.href.replace(/\/$/, '')}/e2e-tester/v1/runs`
}

function createCrewClient({
  request,
  key,
  signal,
  pause,
  attempts = REQUEST_ATTEMPTS,
  timeoutMs = REQUEST_TIMEOUT_MS,
}) {
  async function send(url, { method = 'GET', body, idempotencyKey, parse }) {
    let lastStatus = null
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      if (attempt > 1) await pause(RETRY_PAUSE_MS, signal)
      const timeout = AbortSignal.timeout(timeoutMs)
      let response
      try {
        response = await request(url, {
          method,
          redirect: 'error',
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          headers: {
            Authorization: `Bearer ${key}`,
            ...(body && { 'Content-Type': 'application/json' }),
            ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
          },
          ...(body && { body: JSON.stringify(body) }),
        })
      } catch (error) {
        if (signal?.aborted) throw error
        if (attempt === attempts) {
          throw new CrewE2eError('A API do Crew não respondeu.')
        }
        continue
      }
      lastStatus = response.status
      if (response.status >= 500 && attempt < attempts) continue
      if (!response.ok) {
        throw new CrewE2eError(`A API do Crew respondeu HTTP ${response.status}.`)
      }
      try {
        return await parse(response)
      } catch {
        throw new CrewE2eError('A API do Crew devolveu uma resposta ilegível.')
      }
    }
    throw new CrewE2eError(`A API do Crew respondeu HTTP ${lastStatus}.`)
  }
  return {
    json: (url, options = {}) =>
      send(url, { ...options, parse: (response) => response.json() }),
    bytes: (url) =>
      send(url, {
        parse: async (response) => ({
          data: Buffer.from(await response.arrayBuffer()),
          contentType: response.headers?.get?.('content-type') ?? '',
        }),
      }),
  }
}

async function downloadArtifacts({ client, runsUrl, runId, output, directory }) {
  const artifacts = new Map()
  for (const testCase of output.cases) {
    for (const artifact of testCase.artifacts) artifacts.set(artifact.id, artifact)
  }
  if (artifacts.size === 0) return
  await mkdir(join(directory, 'artifacts'), { recursive: true })
  for (const artifact of artifacts.values()) {
    const { data, contentType } = await client.bytes(
      `${runsUrl}/${runId}/artifacts/${artifact.id}`,
    )
    if (
      data.length !== artifact.bytes ||
      !contentType.startsWith(artifact.content_type)
    ) {
      throw new CrewE2eError('Um artifact baixado diverge da saída do Crew.')
    }
    await writeFile(
      join(
        directory,
        'artifacts',
        `${artifact.id}.${ARTIFACT_EXTENSIONS[artifact.content_type]}`,
      ),
      data,
    )
  }
}

function describeFailure(error) {
  if (error instanceof CrewE2eError) return error.message
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
    return 'A execução foi interrompida antes da conclusão.'
  }
  // Never include the message: it could carry a response body or a secret.
  return `Falha inesperada no chamador (${typeof error?.name === 'string' ? error.name : 'Error'}).`
}

// Runs one milestone through the Crew and always leaves `result.json` in
// `outputDirectory`: the validated output, or a `bloqueado` result with the reason.
export async function runCrewE2eTester({
  entry,
  agentsMarkdown,
  prdMarkdown,
  outputDirectory,
  env = process.env,
  request = fetch,
  pause = sleep,
  log = console.log,
  signal,
  pollAttempts = POLL_ATTEMPTS,
}) {
  let runId
  let isFinished = false
  let runsUrl
  let client
  let result
  try {
    const key = env.E2E_TESTER_API_KEY
    if (!env.CREW_API_URL || !key) {
      throw new CrewE2eError('Configure os secrets CREW_API_URL e E2E_TESTER_API_KEY.')
    }
    runsUrl = parseCrewUrl(env.CREW_API_URL)
    const input = buildRunInput(entry, { agentsMarkdown, prdMarkdown })
    client = createCrewClient({ request, key, signal, pause })
    const created = await client.json(runsUrl, {
      method: 'POST',
      body: input,
      idempotencyKey: buildIdempotencyKey(entry, env.GITHUB_RUN_ATTEMPT ?? '1'),
    })
    if (typeof created?.run_id !== 'string' || !UUID.test(created.run_id)) {
      throw new CrewE2eError('O Crew devolveu um run_id inválido.')
    }
    runId = created.run_id
    log(`Crew E2E run started: ${runId}`)
    let output
    for (let attempt = 1; attempt <= pollAttempts && !isFinished; attempt += 1) {
      const run = await client.json(`${runsUrl}/${runId}`)
      if (run?.run_id !== runId)
        throw new CrewE2eError('O Crew devolveu um run_id divergente.')
      if (run.status === 'completed') {
        isFinished = true
        output = run.output
      } else if (run.status === 'failed') {
        isFinished = true
        const code = /^[a-z_]{1,64}$/.test(run.error?.code ?? '')
          ? run.error.code
          : 'desconhecido'
        throw new CrewE2eError(`O run do Crew falhou com o código ${code}.`)
      } else if (['started', 'running', 'stopping'].includes(run.status)) {
        log(`Crew E2E status: ${run.status} (attempt ${attempt}/${pollAttempts})`)
        await pause(POLL_INTERVAL_MS, signal)
      } else {
        throw new CrewE2eError('O Crew devolveu um status de run inesperado.')
      }
    }
    if (!isFinished) {
      throw new CrewE2eError('O run do Crew excedeu o limite de espera de 80 minutos.')
    }
    validateResult(output, entry)
    await downloadArtifacts({
      client,
      runsUrl,
      runId,
      output,
      directory: outputDirectory,
    })
    result = output
  } catch (error) {
    result = buildBlockedResult(entry, describeFailure(error))
  } finally {
    if (runId && !isFinished) {
      try {
        log(`Requesting cancellation of unfinished Crew run ${runId}.`)
        const stopClient = createCrewClient({
          request,
          key: env.E2E_TESTER_API_KEY,
          pause,
          // Exit trap (SIGINT/SIGTERM): one short attempt, the job is about to be killed.
          ...(signal?.aborted && { attempts: 1, timeoutMs: EXIT_STOP_TIMEOUT_MS }),
        })
        await stopClient.json(`${runsUrl}/${runId}/stop`, { method: 'POST' })
      } catch {
        // Best effort: the Crew deadline stops the run anyway.
      }
    }
  }
  await mkdir(outputDirectory, { recursive: true })
  await writeFile(
    join(outputDirectory, 'result.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  )
  log(`Crew E2E milestone ${entry.number} finished with status ${result.status}.`)
  return result
}

function readOption(argumentsList, name) {
  const index = argumentsList.indexOf(name)
  const value = index === -1 ? undefined : argumentsList[index + 1]
  if (!value || value.startsWith('--')) throw new CrewE2eError(`Missing ${name}.`)
  return value
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2)
    const milestoneNumber = Number(readOption(args, '--milestone'))
    const manifest = JSON.parse(await readFile(readOption(args, '--manifest'), 'utf8'))
    const entry = resolveManifestEntry(manifest, milestoneNumber)
    const readOptional = (name) =>
      readFile(readOption(args, name), 'utf8').catch(() => undefined)
    const controller = new AbortController()
    for (const event of ['SIGINT', 'SIGTERM']) {
      process.once(event, () => controller.abort())
    }
    const result = await runCrewE2eTester({
      entry,
      agentsMarkdown: await readOptional('--agents'),
      prdMarkdown: await readOptional('--prd'),
      outputDirectory: readOption(args, '--output'),
      signal: controller.signal,
    })
    process.exitCode = clearsReleaseGate(result) ? 0 : 1
  } catch (error) {
    console.error(
      error instanceof CrewE2eError
        ? error.message
        : `Crew E2E caller failed (${error?.name ?? 'Error'}); no private details are logged.`,
    )
    process.exitCode = 1
  }
}
