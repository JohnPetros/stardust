import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  CONCLUSION_MARKER,
  buildConclusionComment,
  buildPrepareFailureComment,
  evaluateConclusion,
  findConclusionComment,
  publishConclusion,
  readResults,
  sanitizeText,
} from '../publish-crew-e2e-conclusion.mjs'
import {
  buildBlockedResult,
  clearsReleaseGate,
  resolveManifestEntry,
} from '../run-crew-e2e-tester.mjs'

const HEAD = 'b'.repeat(40)
const REPOSITORY = 'JohnPetros/stardust'
const RUN_URL = `https://github.com/${REPOSITORY}/actions/runs/42`

function milestone(number, requirements = ['RP-01', 'RP-02']) {
  return {
    number,
    title: `Milestone ${number}`,
    url: `https://github.com/${REPOSITORY}/milestone/${number}`,
    prd_path: 'documentation/prds/space/galaxy-page-prd.md',
    prd_url: `https://github.com/${REPOSITORY}/blob/${HEAD}/documentation/prds/space/galaxy-page-prd.md`,
    source_pull_requests: [101],
    affected_requirements: requirements,
  }
}

function manifestOf(...numbers) {
  return {
    repository: REPOSITORY,
    pull_request: 500,
    head_sha: HEAD,
    base_sha: 'a'.repeat(40),
    milestones: numbers.map((number) => milestone(number)),
  }
}

function passed(manifest, number, summary = '2 requisitos passaram.') {
  const entry = resolveManifestEntry(manifest, number)
  return {
    milestone: { number, title: entry.title },
    prd_url: entry.prd_url,
    head_sha: HEAD,
    environment: 'staging',
    status: 'passou',
    summary,
    limitations: [],
    requirements: entry.affected_requirements.map((id) => ({
      id,
      status: 'passou',
      expected: 'esperado',
      observed: 'observado',
      evidence: ['screenshot'],
    })),
    cases: [],
  }
}

function withRequirement(result, index, patch) {
  const requirements = result.requirements.map((item, position) =>
    position === index ? { ...item, ...patch } : item,
  )
  return { ...result, requirements }
}

const failedResult = (manifest, number) => ({
  ...withRequirement(passed(manifest, number), 1, {
    status: 'falhou',
    cause: 'defeito_da_aplicacao',
    fix_suggestion: 'Renderizar o botão `Continuar`.',
    observed: 'O botão não existe.',
  }),
  status: 'falhou',
  summary: '1 requisito falhou.',
})

const blockedRequirement = {
  status: 'bloqueado',
  cause: 'problema_de_teste_ou_ambiente',
  fix_suggestion: 'Defina o viewport em 390px.',
  observed: 'O executor não redimensiona a janela.',
  evidence: [],
}

// The first requirement passed and the second one could not be exercised.
const partlyBlockedResult = (manifest, number) => ({
  ...withRequirement(passed(manifest, number), 1, blockedRequirement),
  status: 'bloqueado',
  summary: '1 requisito passou e 1 ficou bloqueado.',
})

// Nothing was verified: every requirement stayed blocked.
const fullyBlockedResult = (manifest, number) => ({
  ...partlyBlockedResult(manifest, number),
  requirements: partlyBlockedResult(manifest, number).requirements.map((item) => ({
    ...item,
    ...blockedRequirement,
  })),
})

test('requirements the agent could not exercise do not fail a milestone that verified others', () => {
  const manifest = manifestOf(11, 12)
  const results = [partlyBlockedResult(manifest, 11), passed(manifest, 12)]
  assert.equal(clearsReleaseGate(results[0]), true)
  const evaluation = evaluateConclusion(manifest, results)
  assert.equal(evaluation.failed, false)
  assert.equal(evaluation.blockedRequirementCount, 1)
  assert.equal(evaluation.milestones[0].status, 'bloqueado')
  const comment = buildConclusionComment(manifest, results)
  assert.match(comment, /Resultado geral: \*\*aprovado\*\*\./)
  assert.match(comment, /1 requisito\(s\) ficaram bloqueados \(não verificados\)/)
  assert.match(comment, /`RP-02` — \*\*bloqueado\*\*/)
})

test('a milestone with nothing verified, a failed requirement or a system error still fails', () => {
  const manifest = manifestOf(11)
  assert.equal(clearsReleaseGate(fullyBlockedResult(manifest, 11)), false)
  assert.equal(
    evaluateConclusion(manifest, [fullyBlockedResult(manifest, 11)]).failed,
    true,
  )
  const withFailure = {
    ...withRequirement(partlyBlockedResult(manifest, 11), 0, {
      status: 'falhou',
      cause: 'defeito_da_aplicacao',
      fix_suggestion: 'Renderizar o botão.',
      observed: 'O botão não existe.',
    }),
    status: 'falhou',
  }
  assert.equal(clearsReleaseGate(withFailure), false)
  assert.equal(evaluateConclusion(manifest, [withFailure]).failed, true)
  const blockedWithFailure = { ...withFailure, status: 'bloqueado' }
  assert.equal(clearsReleaseGate(blockedWithFailure), false)
  const systemError = buildBlockedResult(
    resolveManifestEntry(manifest, 11),
    'Crew indisponível',
  )
  assert.equal(clearsReleaseGate(systemError), false)
  assert.equal(evaluateConclusion(manifest, [systemError]).failed, true)
  assert.equal(
    evaluateConclusion(manifest, [partlyBlockedResult(manifest, 11)], {
      prepareResult: 'failure',
    }).failed,
    true,
  )
})

test('a passing release is approved and every milestone appears in the Portuguese table', () => {
  const manifest = manifestOf(11, 12)
  const comment = buildConclusionComment(
    manifest,
    [passed(manifest, 11), passed(manifest, 12, 'Tudo certo.')],
    { runUrl: RUN_URL },
  )
  assert.ok(comment.startsWith(`${CONCLUSION_MARKER}\n`))
  assert.match(comment, /## Validação E2E da release pelo Crew/)
  assert.match(comment, new RegExp(`Head SHA: \`${HEAD}\``))
  assert.match(comment, /\| Milestone \| Resultado \| Requisitos \| Resumo \|/)
  assert.match(
    comment,
    /\| \[Milestone 11 — Milestone 11\]\(https:\/\/github\.com\/JohnPetros\/stardust\/milestone\/11\) \| passou \| 2 \| 2 requisitos passaram\. \|/,
  )
  assert.match(comment, /\| passou \| 2 \| Tudo certo\. \|/)
  assert.match(comment, new RegExp(RUN_URL.replaceAll('/', '\\/')))
  assert.match(comment, /Resultado geral: \*\*aprovado\*\*\./)
  assert.equal(comment.includes('Requisitos que exigem atenção'), false)
  assert.equal(
    evaluateConclusion(manifest, [passed(manifest, 11), passed(manifest, 12)]).failed,
    false,
  )
})

test('a milestone without a result appears as bloqueado and fails the conclusion', () => {
  const manifest = manifestOf(11, 12)
  const results = [passed(manifest, 11)]
  const evaluation = evaluateConclusion(manifest, results)
  assert.equal(evaluation.failed, true)
  assert.equal(evaluation.milestones[1].status, 'bloqueado')
  assert.equal(evaluation.milestones[1].requirement_count, 2)
  const comment = buildConclusionComment(manifest, results)
  assert.match(
    comment,
    /\| \[Milestone 12 — Milestone 12\]\(.*\) \| bloqueado \| 2 \| Resultado ausente/,
  )
  assert.match(comment, /Resultado geral: \*\*reprovado\*\*\./)
})

test('failing, blocked and invalid milestones fail while not applicable passes', () => {
  const manifest = manifestOf(11, 12, 13, 14)
  const notApplicable = {
    ...passed(manifest, 14),
    status: 'não_aplicável',
    requirements: passed(manifest, 14).requirements.map((item) => ({
      ...item,
      status: 'não_aplicável',
      evidence: [],
      observed: 'Exclusivo do Backoffice.',
    })),
  }
  assert.deepEqual(
    evaluateConclusion(manifest, [passed(manifest, 11), notApplicable]).milestones.map(
      (item) => item.status,
    ),
    ['passou', 'bloqueado', 'bloqueado', 'não_aplicável'],
  )
  const onlyApplicable = manifestOf(14)
  assert.equal(
    evaluateConclusion(onlyApplicable, [{ ...notApplicable, status: 'não_aplicável' }])
      .failed,
    false,
  )
  assert.equal(evaluateConclusion(manifest, [failedResult(manifest, 11)]).failed, true)
  const blocked = buildBlockedResult(
    resolveManifestEntry(manifest, 12),
    'Crew indisponível',
  )
  const evaluation = evaluateConclusion(manifest, [blocked])
  assert.equal(evaluation.milestones[1].status, 'bloqueado')
  assert.equal(evaluation.failed, true)
  const invalid = { ...passed(manifest, 13), head_sha: 'c'.repeat(40) }
  const invalidEvaluation = evaluateConclusion(manifest, [invalid])
  assert.equal(invalidEvaluation.milestones[2].status, 'bloqueado')
  assert.match(invalidEvaluation.milestones[2].summary, /Resultado inválido/)
})

test('failing requirements are listed with cause and sanitized suggestion', () => {
  const manifest = manifestOf(11)
  const comment = buildConclusionComment(manifest, [failedResult(manifest, 11)])
  assert.match(comment, /### Requisitos que exigem atenção/)
  assert.match(comment, /\*\*Milestone 11\*\*/)
  assert.match(
    comment,
    /- `RP-02` — \*\*falhou\*\* \(defeito_da_aplicacao\): Renderizar o botão Continuar \./,
  )
  assert.equal(comment.includes('RP-01` — **passou'), false)
})

test('summaries are sanitized and truncated to 500 characters', () => {
  const manifest = manifestOf(11)
  const summary = `@usuario\n| coluna | \`código\` [link](x) <img src=x> ${'z'.repeat(800)}`
  const comment = buildConclusionComment(manifest, [passed(manifest, 11, summary)])
  const row = comment.split('\n').find((line) => line.startsWith('| [Milestone 11'))
  const cell = row.split(' | ')[3].replace(/ \|$/, '')
  assert.ok(cell.length <= 500)
  assert.equal(/[\r\n`<>[\]]/.test(cell), false)
  assert.equal(cell.includes('|'), false)
  assert.ok(cell.startsWith('@​usuario'))
  assert.equal(sanitizeText('a\r\nb'), 'a b')
  assert.equal(sanitizeText(undefined), '')
  assert.equal(sanitizeText('x'.repeat(900)).length, 500)
})

test('a release without affected PRDs is approved with a Portuguese notice', () => {
  const manifest = manifestOf()
  const comment = buildConclusionComment(manifest, [])
  assert.match(comment, /Nenhum PRD afetado foi declarado no release PR/)
  assert.match(comment, /Resultado geral: \*\*aprovado\*\*\./)
  assert.equal(evaluateConclusion(manifest, []).failed, false)
})

test('oversized requirement lists are capped and the comment stays under the GitHub limit', () => {
  const requirements = Array.from(
    { length: 100 },
    (_, index) => `RP-${String(index + 1).padStart(3, '0')}`,
  )
  const manifest = { ...manifestOf(11), milestones: [milestone(11, requirements)] }
  const blocked = buildBlockedResult(resolveManifestEntry(manifest, 11), 'x'.repeat(480))
  const comment = buildConclusionComment(manifest, [blocked])
  assert.match(comment, /e mais 80 requisito\(s\)/)
  assert.ok(comment.length < 65_536)
})

test('builds the failure comment used when the manifest does not exist', () => {
  const comment = buildPrepareFailureComment({
    headSha: HEAD,
    runUrl: RUN_URL,
    prepareResult: 'failure',
  })
  assert.ok(comment.startsWith(CONCLUSION_MARKER))
  assert.match(comment, /nenhum milestone foi testado/)
  assert.match(comment, /\*\*failure\*\*/)
  assert.match(comment, /\*\*reprovado\*\*/)
})

test('a failed prepare job is never approved, even with a manifest and no PRD', () => {
  const manifest = manifestOf()
  const options = { prepareResult: 'failure' }
  const comment = buildConclusionComment(manifest, [], options)
  assert.match(comment, /preparação da validação terminou com o estado \*\*failure\*\*/)
  assert.match(comment, /Resultado geral: \*\*reprovado\*\*\./)
  assert.equal(evaluateConclusion(manifest, [], options).failed, true)

  const success = { prepareResult: 'success' }
  assert.match(
    buildConclusionComment(manifest, [], success),
    /Resultado geral: \*\*aprovado\*\*\./,
  )
  assert.equal(evaluateConclusion(manifest, [], success).failed, false)
})

test('finds only the comment with the marker published by the Actions bot', () => {
  const comments = [
    { id: 1, user: { login: 'someone' }, body: `${CONCLUSION_MARKER}\nfake` },
    { id: 2, user: { login: 'github-actions[bot]' }, body: 'outro comentário' },
    { id: 3, user: { login: 'github-actions[bot]' }, body: `${CONCLUSION_MARKER}\nreal` },
    {
      id: 4,
      user: { login: 'github-actions[bot]' },
      body: `${CONCLUSION_MARKER}\nsecond`,
    },
  ]
  assert.equal(findConclusionComment(comments).id, 3)
  assert.equal(findConclusionComment(comments.slice(0, 2)), null)
  assert.equal(findConclusionComment([]), null)
})

function createGithub(existing = []) {
  const calls = []
  const api = async (path, options = {}) => {
    calls.push({ path, ...options })
    if (path.includes('/comments?')) {
      const page = Number(path.match(/[?&]page=(\d+)/)[1])
      return existing.slice((page - 1) * 100, page * 100)
    }
    return { id: 999 }
  }
  return { api, calls }
}

test('creates the comment when none exists', async () => {
  const github = createGithub()
  const logs = []
  const failed = await publishConclusion({
    repository: REPOSITORY,
    pullNumber: 500,
    body: `${CONCLUSION_MARKER}\ncorpo`,
    failed: false,
    api: github.api,
    log: (line) => logs.push(line),
  })
  assert.equal(failed, false)
  const write = github.calls.at(-1)
  assert.equal(write.path, `repos/${REPOSITORY}/issues/500/comments`)
  assert.equal(write.method, 'POST')
  assert.deepEqual(write.body, { body: `${CONCLUSION_MARKER}\ncorpo` })
  assert.match(logs[0], /Published/)
})

test('updates the existing comment, even on a later page of comments', async () => {
  const existing = Array.from({ length: 100 }, (_, index) => ({
    id: index + 1,
    user: { login: 'someone' },
    body: 'x',
  }))
  existing.push({
    id: 777,
    user: { login: 'github-actions[bot]' },
    body: `${CONCLUSION_MARKER}\nold`,
  })
  const github = createGithub(existing)
  const failed = await publishConclusion({
    repository: REPOSITORY,
    pullNumber: 500,
    body: `${CONCLUSION_MARKER}\nnew`,
    failed: true,
    api: github.api,
    log: () => {},
  })
  assert.equal(failed, true)
  assert.equal(github.calls.filter((call) => call.path.includes('/comments?')).length, 2)
  const write = github.calls.at(-1)
  assert.equal(write.path, `repos/${REPOSITORY}/issues/comments/777`)
  assert.equal(write.method, 'PATCH')
  assert.deepEqual(write.body, { body: `${CONCLUSION_MARKER}\nnew` })
})

test('reads result.json files from nested artifact directories and ignores broken ones', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'crew-e2e-conclusion-'))
  try {
    const manifest = manifestOf(11, 12)
    await mkdir(join(directory, 'crew-release-e2e-milestone-11'), { recursive: true })
    await mkdir(join(directory, 'crew-release-e2e-milestone-12', 'artifacts'), {
      recursive: true,
    })
    await writeFile(
      join(directory, 'crew-release-e2e-milestone-11', 'result.json'),
      JSON.stringify(passed(manifest, 11)),
    )
    await writeFile(
      join(directory, 'crew-release-e2e-milestone-12', 'result.json'),
      '{broken',
    )
    await writeFile(
      join(directory, 'crew-release-e2e-milestone-12', 'artifacts', 'a.png'),
      'x',
    )
    const results = readResults(directory)
    assert.equal(results.length, 1)
    assert.equal(results[0].milestone.number, 11)
    assert.equal(evaluateConclusion(manifest, results).milestones[1].status, 'bloqueado')
    assert.deepEqual(readResults(join(directory, 'does-not-exist')), [])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
