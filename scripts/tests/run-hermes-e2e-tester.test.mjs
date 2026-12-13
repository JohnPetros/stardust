import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  buildBlockedResult,
  buildIdempotencyKey,
  buildRunInput,
  parseRunOutput,
  resolveManifestEntry,
  runHermesE2eTester,
  validateResult,
} from '../run-hermes-e2e-tester.mjs'

const HEAD = 'b'.repeat(40)
const BASE = 'a'.repeat(40)
const RUN_ID = 'run_0123456789abcdef'
const OTHER_RUN_ID = 'run_fedcba9876543210'
const RUNS_URL = 'https://hermes.example.com/p/e2e-tester/v1/runs'
const API_KEY = 'k'.repeat(40)
const SECRET_BODY = 'SECRET-RESPONSE-BODY-DO-NOT-LOG'
const MANIFEST = {
  repository: 'JohnPetros/stardust',
  pull_request: 500,
  head_sha: HEAD,
  base_sha: BASE,
  milestones: [
    {
      number: 11,
      title: 'Página de Espaço',
      url: 'https://github.com/JohnPetros/stardust/milestone/11',
      prd_path: 'documentation/prds/space/galaxy-page-prd.md',
      prd_url: `https://github.com/JohnPetros/stardust/blob/${HEAD}/documentation/prds/space/galaxy-page-prd.md`,
      source_pull_requests: [101],
      affected_requirements: ['RP-01', 'RP-02'],
    },
  ],
}
const ENTRY = resolveManifestEntry(MANIFEST, 11)
const ENV = {
  HERMES_API_URL: 'https://hermes.example.com/',
  HERMES_E2E_TESTER_API_KEY: API_KEY,
  GITHUB_RUN_ATTEMPT: '2',
}

function makeOutput(overrides = {}) {
  return {
    milestone: { number: 11, title: 'Página de Espaço' },
    prd_url: ENTRY.prd_url,
    head_sha: HEAD,
    environment: 'staging',
    status: 'falhou',
    summary: '1 requisito passou e 1 falhou.',
    limitations: [],
    requirements: [
      {
        id: 'RP-01',
        status: 'passou',
        expected: 'A trilha carrega.',
        observed: 'A trilha carregou.',
        evidence: ['Screenshot CT-01'],
      },
      {
        id: 'RP-02',
        status: 'falhou',
        expected: 'O botão aparece.',
        observed: 'O botão não existe.',
        evidence: ['Snapshot sem o botão'],
        cause: 'defeito_da_aplicacao',
        fix_suggestion: 'Renderizar o botão.',
      },
    ],
    cases: [
      {
        id: 'CT-01',
        title: 'Trilha',
        requirements: ['RP-01'],
        auth: 'explorer',
        status: 'passou',
        summary: 'Passou.',
      },
      {
        id: 'CT-02',
        title: 'Botão',
        requirements: ['RP-02'],
        auth: 'anonymous',
        status: 'falhou',
        summary: 'Falhou.',
        failure: { cause: 'defeito_da_aplicacao', fix_suggestion: 'Renderizar o botão.' },
      },
    ],
    ...overrides,
  }
}

function passingOutput() {
  return makeOutput({
    status: 'passou',
    requirements: makeOutput().requirements.map((requirement) => ({
      id: requirement.id,
      status: 'passou',
      expected: requirement.expected,
      observed: requirement.observed,
      evidence: ['Evidência'],
    })),
    cases: [makeOutput().cases[0]],
  })
}

function response(status, body = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

// Fake Hermes: `statuses` are the run statuses answered by successive GETs. Hermes
// returns the agent's answer as text, so an object output is sent as JSON text.
function createHermes({
  statuses = ['running', 'completed'],
  output = passingOutput(),
  create,
  run,
} = {}) {
  const calls = []
  let polls = 0
  const request = async (url, init) => {
    calls.push({ url, init })
    const path = new URL(url).pathname
    if (init.method === 'POST' && path.endsWith('/stop')) {
      return response(200, { run_id: RUN_ID, status: 'stopping' })
    }
    if (init.method === 'POST')
      return create ? create() : response(202, { run_id: RUN_ID, status: 'started' })
    const status = statuses[Math.min(polls++, statuses.length - 1)]
    if (run) return run(status, polls)
    return response(200, {
      run_id: RUN_ID,
      status,
      ...(status === 'completed' && {
        output: typeof output === 'string' ? output : JSON.stringify(output),
      }),
    })
  }
  return { calls, request }
}

async function execute(options = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'hermes-e2e-caller-'))
  const logs = []
  const pauses = []
  try {
    const hermes = options.hermes ?? createHermes()
    const result = await runHermesE2eTester({
      entry: ENTRY,
      agentsMarkdown: 'AGENTS do base',
      prdMarkdown: '# PRD do head',
      outputDirectory: join(directory, 'out'),
      env: ENV,
      request: hermes.request,
      pause: async (milliseconds) => {
        pauses.push(milliseconds)
      },
      log: (line) => logs.push(line),
      ...options.run,
    })
    const written = JSON.parse(
      await readFile(join(directory, 'out', 'result.json'), 'utf8'),
    )
    return { hermes, result, written, logs, pauses, directory }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

const stopCalls = (hermes) => hermes.calls.filter(({ url }) => url.endsWith('/stop'))

test('builds the run input and the contracted idempotency key', () => {
  const input = buildRunInput(ENTRY, { agentsMarkdown: 'AGENTS', prdMarkdown: 'PRD' })
  assert.deepEqual(input, {
    repository: 'JohnPetros/stardust',
    release_pull_number: 500,
    head_sha: HEAD,
    base_sha: BASE,
    environment: 'staging',
    milestone: {
      number: 11,
      title: 'Página de Espaço',
      prd_path: 'documentation/prds/space/galaxy-page-prd.md',
      prd_url: ENTRY.prd_url,
    },
    affected_requirements: ['RP-01', 'RP-02'],
    prd_markdown: 'PRD',
    trusted_instructions: 'AGENTS',
  })
  assert.equal(
    buildIdempotencyKey(ENTRY, '3'),
    `JohnPetros/stardust:release:500:${HEAD}:milestone:11:attempt:3`,
  )
})

test('enforces the size limits of the instructions and of the PRD', () => {
  const ok = { agentsMarkdown: 'a'.repeat(100_000), prdMarkdown: 'p'.repeat(200_000) }
  assert.doesNotThrow(() => buildRunInput(ENTRY, ok))
  assert.throws(
    () => buildRunInput(ENTRY, { ...ok, agentsMarkdown: 'a'.repeat(100_001) }),
    /AGENTS\.md/,
  )
  assert.throws(
    () => buildRunInput(ENTRY, { ...ok, prdMarkdown: 'p'.repeat(200_001) }),
    /PRD/,
  )
  assert.throws(() => buildRunInput(ENTRY, { ...ok, agentsMarkdown: '  ' }), /AGENTS\.md/)
  assert.throws(() => buildRunInput(ENTRY, { ...ok, prdMarkdown: undefined }), /PRD/)
})

test('resolves the manifest entry or fails for an unknown milestone', () => {
  assert.equal(ENTRY.head_sha, HEAD)
  assert.equal(ENTRY.pull_request, 500)
  assert.throws(() => resolveManifestEntry(MANIFEST, 99), /milestone 99/)
})

test('creates the run, polls every 10 seconds and writes result.json', async () => {
  const { hermes, result, written, pauses, logs } = await execute({
    hermes: createHermes({
      statuses: ['queued', 'started', 'unknown', 'running', 'completed'],
      output: makeOutput(),
    }),
  })
  const [create, ...rest] = hermes.calls
  assert.equal(create.url, RUNS_URL)
  assert.equal(create.init.method, 'POST')
  assert.equal(create.init.redirect, 'error')
  assert.equal(create.init.headers.Authorization, `Bearer ${API_KEY}`)
  assert.equal(
    create.init.headers['Idempotency-Key'],
    `JohnPetros/stardust:release:500:${HEAD}:milestone:11:attempt:2`,
  )
  const input = JSON.parse(JSON.parse(create.init.body).input)
  assert.equal(input.trusted_instructions, 'AGENTS do base')
  assert.equal(input.prd_markdown, '# PRD do head')
  assert.deepEqual(
    rest.map(({ url }) => url),
    Array(5).fill(`${RUNS_URL}/${RUN_ID}`),
  )
  assert.deepEqual(pauses, Array(4).fill(10_000))
  assert.equal(result.status, 'falhou')
  assert.deepEqual(written, result)
  assert.equal(stopCalls(hermes).length, 0)
  assert.match(logs.join('\n'), /Hermes E2E run started/)
})

test('a passing run is written as is and stops nothing', async () => {
  const { result, written, hermes } = await execute()
  assert.equal(result.status, 'passou')
  assert.deepEqual(
    written.requirements.map((item) => item.id),
    ['RP-01', 'RP-02'],
  )
  assert.equal(stopCalls(hermes).length, 0)
})

test('polling stops at the deadline, the run is cancelled and the result is bloqueado', async () => {
  const { result, hermes, pauses } = await execute({
    hermes: createHermes({ statuses: ['running'] }),
    run: { pollAttempts: 4 },
  })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /excedeu o limite de espera de 80 minutos/)
  assert.equal(pauses.length, 4)
  assert.equal(stopCalls(hermes).length, 1)
  assert.equal(stopCalls(hermes)[0].init.method, 'POST')
  assert.equal(stopCalls(hermes)[0].url, `${RUNS_URL}/${RUN_ID}/stop`)
  assert.deepEqual(
    result.requirements.map(({ id, status }) => [id, status]),
    [
      ['RP-01', 'bloqueado'],
      ['RP-02', 'bloqueado'],
    ],
  )
  assert.doesNotThrow(() => validateResult(result, ENTRY))
})

test('an aborted caller (exit trap) cancels the unfinished run', async () => {
  const controller = new AbortController()
  const hermes = createHermes({ statuses: ['running'] })
  const { result, hermes: used } = await execute({
    hermes,
    run: {
      signal: controller.signal,
      pause: async () => controller.abort(),
      request: (url, init) => {
        if (init.signal.aborted) {
          const error = new Error('aborted')
          error.name = 'AbortError'
          return Promise.reject(error)
        }
        return hermes.request(url, init)
      },
    },
  })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /interrompida/)
  assert.equal(stopCalls(used).length, 1)
})

test('the exit-trap stop is a single short attempt, the normal stop keeps retrying', async () => {
  const stops = []
  const failingStop = (hermes) => (url, init) => {
    if (!url.endsWith('/stop')) return hermes.request(url, init)
    stops.push(init)
    return Promise.resolve(response(503, {}))
  }
  const controller = new AbortController()
  const aborted = createHermes({ statuses: ['running'] })
  const abortedRun = await execute({
    hermes: aborted,
    run: {
      signal: controller.signal,
      pause: async () => controller.abort(),
      request: (url, init) => {
        if (init.signal.aborted && !url.endsWith('/stop')) {
          const error = new Error('aborted')
          error.name = 'AbortError'
          return Promise.reject(error)
        }
        return failingStop(aborted)(url, init)
      },
    },
  })
  assert.equal(abortedRun.result.status, 'bloqueado')
  assert.equal(stops.length, 1)
  assert.equal(abortedRun.pauses.filter((ms) => ms === 5_000).length, 0)
  stops.length = 0

  const normal = createHermes({ statuses: ['running'] })
  const normalRun = await execute({
    hermes: normal,
    run: { pollAttempts: 1, request: failingStop(normal) },
  })
  assert.equal(normalRun.result.status, 'bloqueado')
  assert.equal(stops.length, 3)
  assert.equal(normalRun.pauses.filter((ms) => ms === 5_000).length, 2)
})

test('the exit trap interrupts the polling pause', async () => {
  const controller = new AbortController()
  const hermes = createHermes({ statuses: ['running'] })
  const startedAt = Date.now()
  const { result } = await execute({
    hermes,
    run: {
      signal: controller.signal,
      pause: undefined,
      request: (url, init) => {
        if (init.signal.aborted) {
          return Promise.reject(new DOMException('aborted', 'AbortError'))
        }
        if (init.method === 'GET') setTimeout(() => controller.abort(), 20)
        return hermes.request(url, init)
      },
    },
  })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /interrompida/)
  assert.equal(stopCalls(hermes).length, 1)
  // The default pause is 10 s: finishing sooner proves the signal cut it short.
  assert.ok(Date.now() - startedAt < 5_000)
})

test('a Hermes run that fails is blocked without a stop and reports only the code', async () => {
  const hermes = createHermes({
    run: () =>
      response(200, {
        run_id: RUN_ID,
        status: 'failed',
        error: { code: 'invalid_plan', message: SECRET_BODY },
      }),
  })
  const { result, logs, hermes: used } = await execute({ hermes })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /código invalid_plan/)
  assert.equal(stopCalls(used).length, 0)
  assert.equal(JSON.stringify(result).includes(SECRET_BODY), false)
  assert.equal(logs.join('\n').includes(SECRET_BODY), false)
})

test('unexpected statuses, mismatched run ids and invalid run ids are blocked', async () => {
  const unexpected = await execute({
    hermes: createHermes({
      run: () => response(200, { run_id: RUN_ID, status: 'weird' }),
    }),
  })
  assert.match(unexpected.result.limitations[0], /status de run inesperado/)
  const mismatched = await execute({
    hermes: createHermes({
      run: () => response(200, { run_id: OTHER_RUN_ID, status: 'running' }),
    }),
  })
  assert.match(mismatched.result.limitations[0], /run_id divergente/)
  assert.equal(stopCalls(mismatched.hermes).length, 1)
  const invalid = await execute({
    hermes: createHermes({ create: () => response(202, { run_id: 'not a run id' }) }),
  })
  assert.match(invalid.result.limitations[0], /run_id inválido/)
  assert.equal(stopCalls(invalid.hermes).length, 0)
})

test('an HTTP error is blocked with its status but never with the response body', async () => {
  const { result, logs, written } = await execute({
    hermes: createHermes({ create: () => response(401, { error: SECRET_BODY }) }),
  })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /HTTP 401/)
  assert.equal(JSON.stringify(written).includes(SECRET_BODY), false)
  assert.equal(logs.join('\n').includes(SECRET_BODY), false)
})

test('retries 5xx and network failures of an idempotent request', async () => {
  let attempts = 0
  const hermes = createHermes({
    create: () => {
      attempts += 1
      if (attempts === 1) return response(503, {})
      if (attempts === 2) throw new Error(SECRET_BODY)
      return response(202, { run_id: RUN_ID, status: 'started' })
    },
  })
  const { result, pauses, logs } = await execute({ hermes })
  assert.equal(attempts, 3)
  assert.equal(result.status, 'passou')
  assert.deepEqual(pauses.slice(0, 2), [5_000, 5_000])
  assert.equal(logs.join('\n').includes(SECRET_BODY), false)
  const exhausted = await execute({
    hermes: createHermes({ create: () => response(500, {}) }),
  })
  assert.match(exhausted.result.limitations[0], /HTTP 500/)
})

test('a request that throws never leaks its message into the result', async () => {
  const { result, written } = await execute({
    hermes: createHermes({
      create: () => {
        throw new Error(SECRET_BODY)
      },
    }),
  })
  assert.equal(result.status, 'bloqueado')
  assert.equal(JSON.stringify(written).includes(SECRET_BODY), false)
})

test('misconfiguration is blocked before any request', async () => {
  for (const [env, pattern] of [
    [{ ...ENV, HERMES_E2E_TESTER_API_KEY: '' }, /Configure os secrets/],
    [{ ...ENV, HERMES_API_URL: '' }, /Configure os secrets/],
    [{ ...ENV, HERMES_API_URL: 'not a url' }, /não é uma URL válida/],
    [{ ...ENV, HERMES_API_URL: 'http://hermes.example.com' }, /HTTPS/],
    [{ ...ENV, HERMES_API_URL: 'https://user:pass@hermes.example.com' }, /HTTPS/],
    [{ ...ENV, HERMES_API_URL: 'https://hermes.example.com/?x=1' }, /HTTPS/],
  ]) {
    const { result, hermes } = await execute({ run: { env } })
    assert.equal(result.status, 'bloqueado')
    assert.match(result.limitations[0], pattern)
    assert.equal(hermes.calls.length, 0)
  }
  const local = await execute({
    run: { env: { ...ENV, HERMES_API_URL: 'http://localhost:8642' } },
  })
  assert.equal(local.result.status, 'passou')
})

test('an oversized PRD or instructions are blocked before creating the run', async () => {
  const { result, hermes } = await execute({ run: { prdMarkdown: 'p'.repeat(200_001) } })
  assert.equal(result.status, 'bloqueado')
  assert.equal(hermes.calls.length, 0)
})

test('an invalid output is blocked and the failure message never echoes the output', async () => {
  const invalid = makeOutput({ summary: SECRET_BODY, status: 'passou' })
  const { result, written } = await execute({ hermes: createHermes({ output: invalid }) })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /Saída do Hermes inválida/)
  assert.equal(JSON.stringify(written).includes(SECRET_BODY), false)
})

test('cancelled and interrupted runs are terminal and blocked without a stop', async () => {
  for (const status of ['cancelled', 'interrupted']) {
    const { result, hermes } = await execute({
      hermes: createHermes({ statuses: [status] }),
    })
    assert.equal(result.status, 'bloqueado')
    assert.match(result.limitations[0], new RegExp(`terminou como ${status}`))
    assert.equal(stopCalls(hermes).length, 0)
  }
})

test('a text answer that is not JSON is blocked without echoing it', async () => {
  const { result, written } = await execute({
    hermes: createHermes({ output: `Resultado: ${SECRET_BODY}` }),
  })
  assert.equal(result.status, 'bloqueado')
  assert.match(result.limitations[0], /não é JSON/)
  assert.equal(JSON.stringify(written).includes(SECRET_BODY), false)
})

test('parseRunOutput accepts plain JSON or one surrounding fence only', () => {
  const output = passingOutput()
  assert.deepEqual(parseRunOutput(JSON.stringify(output)), output)
  assert.deepEqual(
    parseRunOutput(`\`\`\`json\n${JSON.stringify(output)}\n\`\`\``),
    output,
  )
  assert.throws(
    () => parseRunOutput(`Aqui está:\n${JSON.stringify(output)}`),
    /não é JSON/,
  )
  assert.throws(() => parseRunOutput(''), /não devolveu saída/)
  assert.throws(() => parseRunOutput(undefined), /não devolveu saída/)
})

test('validateResult accepts the contracted shapes and rejects every inconsistency', () => {
  assert.doesNotThrow(() => validateResult(makeOutput(), ENTRY))
  const cases = {
    'extra key': { ...makeOutput(), extra: true },
    'wrong milestone': makeOutput({ milestone: { number: 12, title: 'x' } }),
    'wrong prd_url': makeOutput({
      prd_url: 'https://github.com/JohnPetros/stardust/blob/x/y',
    }),
    'wrong head_sha': makeOutput({ head_sha: 'c'.repeat(40) }),
    'wrong environment': makeOutput({ environment: 'production' }),
    'bad status': makeOutput({ status: 'ok' }),
    'status inconsistent with requirements': makeOutput({ status: 'passou' }),
    'summary too long': makeOutput({ summary: 'x'.repeat(2001) }),
    'too many limitations': makeOutput({ limitations: Array(51).fill('x') }),
    'limitation too long': makeOutput({ limitations: ['x'.repeat(501)] }),
    'missing requirement': makeOutput({ requirements: [makeOutput().requirements[0]] }),
    'extra requirement': makeOutput({
      requirements: [
        ...makeOutput().requirements,
        { ...makeOutput().requirements[0], id: 'RP-03' },
      ],
    }),
    'duplicate requirement': makeOutput({
      requirements: [makeOutput().requirements[0], makeOutput().requirements[0]],
    }),
    'too many cases': makeOutput({
      cases: Array.from({ length: 16 }, (_, index) => ({
        ...makeOutput().cases[0],
        id: `CT-${String(index + 1).padStart(2, '0')}`,
      })),
    }),
    'duplicate case ids': makeOutput({
      cases: [makeOutput().cases[0], makeOutput().cases[0]],
    }),
    'case cites a requirement outside the set': makeOutput({
      cases: [{ ...makeOutput().cases[0], requirements: ['RP-99'] }],
    }),
    'failed case without failure': makeOutput({
      cases: [{ ...makeOutput().cases[1], failure: undefined }],
    }),
    'passed case with failure': makeOutput({
      cases: [
        {
          ...makeOutput().cases[0],
          failure: { cause: 'defeito_da_aplicacao', fix_suggestion: 'x' },
        },
      ],
    }),
    'case with artifacts': makeOutput({
      cases: [{ ...makeOutput().cases[0], artifacts: [] }],
    }),
    'passed requirement without evidence': makeOutput({
      status: 'passou',
      requirements: makeOutput().requirements.map((item) => ({
        ...item,
        status: 'passou',
        evidence: [],
      })),
    }),
    'failed requirement without cause': makeOutput({
      requirements: [
        makeOutput().requirements[0],
        { ...makeOutput().requirements[1], cause: undefined },
      ],
    }),
    'blocked requirement without suggestion': makeOutput({
      requirements: [
        makeOutput().requirements[0],
        { ...makeOutput().requirements[1], status: 'bloqueado', fix_suggestion: '' },
      ],
      status: 'bloqueado',
    }),
    'unknown cause': makeOutput({
      requirements: [
        makeOutput().requirements[0],
        { ...makeOutput().requirements[1], cause: 'culpa_do_usuario' },
      ],
    }),
    'not applicable without reason': makeOutput({
      status: 'não_aplicável',
      requirements: makeOutput().requirements.map((item) => ({
        id: item.id,
        status: 'não_aplicável',
        expected: 'x',
        observed: '',
        evidence: [],
      })),
      cases: [],
    }),
  }
  for (const [name, output] of Object.entries(cases)) {
    assert.throws(() => validateResult(output, ENTRY), /Saída do Hermes inválida/, name)
  }
})

test('validateResult applies the aggregation order and accepts not applicable', () => {
  const notApplicable = makeOutput({
    status: 'não_aplicável',
    requirements: makeOutput().requirements.map((item) => ({
      id: item.id,
      status: 'não_aplicável',
      expected: 'x',
      observed: 'Exclusivo do Backoffice.',
      evidence: [],
    })),
    cases: [],
  })
  assert.doesNotThrow(() => validateResult(notApplicable, ENTRY))
  const mixed = makeOutput({
    status: 'passou',
    requirements: [makeOutput().requirements[0], { ...notApplicable.requirements[1] }],
    cases: [makeOutput().cases[0]],
  })
  assert.doesNotThrow(() => validateResult(mixed, ENTRY))
  const blocked = makeOutput({
    status: 'bloqueado',
    requirements: [
      makeOutput().requirements[0],
      { ...makeOutput().requirements[1], status: 'bloqueado' },
    ],
  })
  assert.doesNotThrow(() => validateResult(blocked, ENTRY))
  assert.throws(
    () => validateResult({ ...blocked, status: 'falhou' }, ENTRY),
    /inconsistente/,
  )
})

test('the blocked result is a valid output with every affected requirement blocked', () => {
  const result = buildBlockedResult(ENTRY, 'motivo\ncom quebra de linha')
  assert.doesNotThrow(() => validateResult(result, ENTRY))
  assert.equal(result.status, 'bloqueado')
  assert.equal(result.limitations[0], 'motivo com quebra de linha')
  assert.deepEqual(result.cases, [])
  assert.equal(buildBlockedResult(ENTRY, 'x'.repeat(900)).limitations[0].length, 500)
})

test('no secret reaches the logs or the written result', async () => {
  const { logs, written } = await execute({
    hermes: createHermes({ output: makeOutput() }),
  })
  assert.equal(logs.join('\n').includes(API_KEY), false)
  assert.equal(JSON.stringify(written).includes(API_KEY), false)
  assert.equal(logs.join('\n').includes('PRD do head'), false)
})
