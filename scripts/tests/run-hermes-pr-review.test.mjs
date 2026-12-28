import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { test } from 'node:test'

import {
  buildReviewInput,
  describeUnexpectedError,
  filterDiffHunks,
  listReviewedShas,
  parseReviewOutput,
  runHermesReview,
  selectApplicableWorkflows,
  validateReview,
} from '../run-hermes-pr-review.mjs'

const REVIEW_INPUT_KEYS = [
  'agents_md',
  'base_sha',
  'changed_files',
  'changed_lines',
  'diff',
  'head_sha',
  'pull_number',
  'range_base_sha',
  'regression_facts',
  'repository',
  'review_md',
  'review_mode',
]
const assertReviewInputShape = (input) =>
  assert.deepEqual(Object.keys(input).sort(), REVIEW_INPUT_KEYS)
const BASE = 'a'.repeat(40)
const HEAD = 'b'.repeat(40)
const RUN_ID = '00000000-0000-4000-8000-000000000001'
const COMMENT_URL = 'https://github.com/JohnPetros/stardust/pull/1#discussion_r1'
const REPOSITORY = 'JohnPetros/stardust'
const PR = {
  number: 1,
  draft: false,
  state: 'open',
  base: { sha: BASE, ref: 'main' },
  head: { sha: HEAD, repo: { full_name: REPOSITORY } },
}
const FINDING = {
  path: 'apps/web/example.ts',
  line: 2,
  area: 'security',
  severity: 'P2',
  title: 'Valide a entrada',
  body: 'A entrada precisa de validação antes do uso.',
}

function readWorkflow(file) {
  try {
    return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

function makeOutput(overrides = {}) {
  return {
    scope: 'repository',
    head_sha: HEAD,
    review_status: 'complete',
    summary: 'Revisão concluída.',
    findings: [FINDING],
    ...overrides,
  }
}

// Hermes runs take the review input as a JSON string and answer with the agent's text.
function readRunInput(config) {
  return JSON.parse(JSON.parse(config.body).input)
}

function toRunOutput(output) {
  return typeof output === 'string' ? output : JSON.stringify(output)
}

function createFixture(options = {}) {
  const requests = []
  const publications = []
  const updates = []
  const reactions = []
  const gitCalls = []
  const ciCalls = []
  let pollsCount = 0
  const changedPath = options.changedPath ?? FINDING.path
  const runGit = (...args) => {
    gitCalls.push(args)
    if (args[0] === 'fetch') return ''
    if (args[0] === 'rev-parse') return HEAD
    if (args[0] === 'merge-base') return BASE
    if (args[0] === 'ls-tree')
      return readdirSync(new URL('../../.github/workflows', import.meta.url)).join('\n')
    if (args[0] === 'show') {
      if (args[1].endsWith(':AGENTS.md')) return 'Trusted base instructions'
      if (args[1].endsWith(':documentation/rules/pr-review-rules.md'))
        return 'Trusted base policy'
      const file = args[1].slice(41)
      return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
    }
    if (args.includes('--name-only'))
      return args.includes('--diff-filter=D') ? '' : `${changedPath}\0`
    return `diff --git a/${changedPath} b/${changedPath}\n--- a/${changedPath}\n+++ b/${changedPath}\n@@ -1 +1,2 @@\n first\n+second\n`
  }
  const api = async (path, body, method) => {
    if (method === 'PUT') {
      if (options.updateError) throw options.updateError
      updates.push({ path, body: body.body })
      return { id: 123 }
    }
    if (path.endsWith('/reactions')) {
      if (options.reactionError) throw options.reactionError
      reactions.push({ path, body })
      return { id: 456 }
    }
    if (body) {
      publications.push(body)
      return { id: 123 }
    }
    if (path.includes('/actions/runs?')) {
      ciCalls.push(path)
      const names = [
        'core-package',
        'server-app',
        'web-app',
        'backoffice-app',
        'backoffice-cli',
      ]
      const runs = names.map((name, index) => ({
        id: index + 1,
        run_attempt: 1,
        head_sha: HEAD,
        path: `.github/workflows/${name}-ci.yaml`,
        status: 'completed',
        conclusion: 'success',
        pull_requests: [{ number: 1 }],
      }))
      return { workflow_runs: options.runs ? options.runs(runs, ciCalls.length) : runs }
    }
    if (path.includes('/reviews?')) return options.reviews ?? []
    if (path.includes('/comments?')) {
      const published = publications.flatMap(({ comments = [] }) =>
        comments.map((comment) => ({ ...comment, html_url: COMMENT_URL })),
      )
      return [...(options.comments ?? []), ...published]
    }
    return options.currentPr?.() ?? PR
  }
  const request = async (url, config) => {
    requests.push({ url, config })
    if (options.httpError) return { ok: false, status: options.httpError }
    const body =
      config.method === 'POST'
        ? { run_id: options.runId ?? RUN_ID, status: 'started' }
        : {
            run_id: RUN_ID,
            status:
              options.status ??
              options.statuses?.[pollsCount++] ??
              (pollsCount++ === 0 ? 'running' : 'completed'),
            output: toRunOutput(options.output ?? makeOutput()),
            ...(options.runError !== undefined && { error: options.runError }),
          }
    return { ok: true, json: async () => body }
  }
  return {
    requests,
    publications,
    updates,
    reactions,
    gitCalls,
    ciCalls,
    args: {
      event: { repository: { full_name: REPOSITORY }, pull_request: structuredClone(PR) },
      env: {
        HERMES_API_URL: 'https://hermes.example.test',
        HERMES_API_KEY: 'fixture-only-key',
        GITHUB_RUN_ID: '100',
        GITHUB_RUN_ATTEMPT: '2',
      },
      api,
      runGit,
      request,
      pause: async () => {},
      log: () => {},
      ciAttempts: 2,
      reviewAttempts: 3,
    },
  }
}

test('calls Hermes with the strict input and publishes RIGHT-side findings on the reviewed SHA', async () => {
  const fixture = createFixture()
  await runHermesReview(fixture.args)
  const { url, config } = fixture.requests[0]
  assert.equal(url, 'https://hermes.example.test/p/pr-reviewer/v1/runs')
  assert.equal(config.redirect, 'error')
  assert.equal(config.headers.Authorization, 'Bearer fixture-only-key')
  assert.equal(config.headers['Idempotency-Key'], `hermes:pr:1:${BASE}:${HEAD}:100:2`)
  const input = readRunInput(config)
  assertReviewInputShape(input)
  assert.equal(input.repository, REPOSITORY)
  assert.equal(input.review_mode, 'full')
  assert.equal(input.agents_md, 'Trusted base instructions')
  assert.equal(input.review_md, 'Trusted base policy')
  assert.deepEqual(input.changed_lines, [{ path: FINDING.path, line: 2 }])
  assert.deepEqual(input.regression_facts, { deleted_files: [], changed_migrations: [] })
  assert.equal(fixture.requests.length, 3)
  assert.equal(fixture.publications.length, 1)
  const review = fixture.publications[0]
  assert.equal(review.commit_id, HEAD)
  assert.equal(review.event, 'COMMENT')
  assert.ok(review.body.startsWith(`<!-- crew-code-review:${HEAD}:complete -->\n`))
  assert.match(review.body, /## 📋 Resumo da revisão/)
  assert.match(review.body, /Mudanças solicitadas, com 1 P2/)
  assert.equal(review.comments[0].side, 'RIGHT')
  assert.equal(review.comments[0].line, 2)
  assert.match(
    review.comments[0].body,
    /^### 🟠 P2 · Segurança\n\n\*\*Valide a entrada\*\*\n\n/,
  )
  assert.ok(fixture.gitCalls.every((args) => args[0] !== 'checkout'))
})

test('reacts with eyes on the PR once the Hermes run starts', async () => {
  const fixture = createFixture()
  await runHermesReview(fixture.args)
  assert.deepEqual(fixture.reactions, [
    {
      path: 'repos/JohnPetros/stardust/issues/1/reactions',
      body: { content: 'eyes' },
    },
  ])
  const refused = createFixture({ httpError: 503 })
  await assert.rejects(runHermesReview(refused.args), /HTTP 503/)
  assert.deepEqual(refused.reactions, [])
})

test('publishes the review even when the reaction fails', async () => {
  const fixture = createFixture({ reactionError: new Error('private detail') })
  const logs = []
  await runHermesReview({ ...fixture.args, log: (line) => logs.push(line) })
  assert.equal(fixture.publications.length, 1)
  assert.ok(logs.some((line) => line.includes('no start reaction')))
  assert.ok(logs.every((line) => !line.includes('private detail')))
})

test('waits for the applicable CI and refuses a failing check before requesting a paid review', async () => {
  const pending = createFixture({
    runs: (runs, attempt) =>
      runs.map((run) =>
        run.path.endsWith('web-app-ci.yaml') && attempt === 1
          ? { ...run, status: 'in_progress' }
          : run,
      ),
  })
  await runHermesReview(pending.args)
  assert.equal(pending.ciCalls.length, 2)
  const failed = createFixture({
    runs: (runs) =>
      runs.map((run) =>
        run.path.endsWith('web-app-ci.yaml') ? { ...run, conclusion: 'failure' } : run,
      ),
  })
  await assert.rejects(runHermesReview(failed.args), /CI failed: web-app-ci/)
  assert.equal(failed.requests.length, 0)
})

test('does not wait for path-filtered CI on documentation-only PRs', async () => {
  const fixture = createFixture({
    changedPath: 'documentation/example.md',
    output: makeOutput({ findings: [] }),
    runs: () => {
      throw new Error('CI should not be queried')
    },
  })
  await runHermesReview(fixture.args)
  assert.equal(fixture.publications[0].comments, undefined)
})

test('times out when an applicable CI has not started; ignores runs from other PRs', async () => {
  const fixture = createFixture({
    runs: (runs) => runs.map((run) => ({ ...run, pull_requests: [{ number: 2 }] })),
  })
  await assert.rejects(runHermesReview(fixture.args), /Timed out waiting/)
  assert.equal(fixture.requests.length, 0)
})

test('uses current CI path filters, including shared packages, workflow changes and renames', () => {
  assert.deepEqual(selectApplicableWorkflows(readWorkflow, ['apps/web/a.ts']), [
    'web-app-ci.yaml',
  ])
  assert.equal(selectApplicableWorkflows(readWorkflow, ['packages/core/a.ts']).length, 5)
  assert.equal(
    selectApplicableWorkflows(readWorkflow, ['.github/workflows/pr-review.yaml'])
      .length,
    5,
  )
  assert.deepEqual(
    selectApplicableWorkflows(readWorkflow, ['apps/backoffice-cli/src/main.ts']),
    ['backoffice-cli-ci.yaml'],
  )
  assert.deepEqual(
    selectApplicableWorkflows(readWorkflow, [
      'apps/web/deleted.ts',
      'documentation/new.md',
    ]),
    ['web-app-ci.yaml'],
  )
  assert.deepEqual(selectApplicableWorkflows(readWorkflow, ['documentation/a.md']), [])
  assert.throws(
    () => selectApplicableWorkflows(() => '  pull_request:\n    paths: ["**"]', ['a']),
    /Unsupported/,
  )
})

test('recognizes the Backoffice CI workflow', () => {
  const file = 'backoffice-app-ci.yaml'
  const source = '  pull_request:\n    paths:\n      - "apps/backoffice/**"\n'
  assert.deepEqual(
    selectApplicableWorkflows(
      (path) => (path.endsWith(file) ? source : null),
      ['apps/backoffice/example.ts'],
    ),
    [file],
  )
})

test('skips forks, drafts and PRs outside main without touching credentials or APIs', async () => {
  for (const mutate of [
    (pr) => {
      pr.draft = true
    },
    (pr) => {
      pr.head.repo.full_name = 'external/fork'
    },
    (pr) => {
      pr.base.ref = 'production'
    },
  ]) {
    const fixture = createFixture()
    mutate(fixture.args.event.pull_request)
    fixture.args.api = () => {
      throw new Error('Must not access GitHub')
    }
    fixture.args.env = {}
    await runHermesReview(fixture.args)
    assert.equal(fixture.requests.length, 0)
  }
})

test('guards completed reviews only when authored by the Actions bot for this commit', async () => {
  const review = {
    state: 'COMMENTED',
    commit_id: HEAD,
    user: { login: 'github-actions[bot]' },
    body: `<!-- crew-code-review:${HEAD}:complete -->\nComplete`,
  }
  const completed = createFixture({ reviews: [review] })
  await runHermesReview(completed.args)
  assert.equal(completed.requests.length, 0)
  for (const change of [
    { user: { login: 'somebody' } },
    { state: 'PENDING' },
    { commit_id: BASE },
  ]) {
    const fixture = createFixture({ reviews: [{ ...review, ...change }] })
    await runHermesReview(fixture.args)
    assert.equal(fixture.publications.length, 1)
  }
})

test('validates credentials and forbids insecure URLs before sending any request', async () => {
  for (const env of [
    {},
    { HERMES_API_URL: 'http://hermes.example.test', HERMES_API_KEY: 'fixture' },
  ]) {
    const fixture = createFixture()
    fixture.args.env = env
    await assert.rejects(runHermesReview(fixture.args), /GitHub secrets|HTTPS/)
    assert.equal(fixture.requests.length, 0)
  }
})

test('rejects stale, closed or newly drafted PRs before spending or posting', async () => {
  for (const current of [
    { ...PR, state: 'closed' },
    { ...PR, draft: true },
    { ...PR, head: { ...PR.head, sha: BASE } },
  ]) {
    const fixture = createFixture({ currentPr: () => current })
    await assert.rejects(runHermesReview(fixture.args), /refusing stale/)
    assert.equal(fixture.requests.length, 0)
  }
  const fixture = createFixture({
    currentPr: () => (fixture.requests.length ? { ...PR, state: 'closed' } : PR),
  })
  await assert.rejects(runHermesReview(fixture.args), /refusing stale/)
  assert.equal(fixture.publications.length, 0)
})

test('rejects malformed, stale and out-of-scope model findings without publishing them', async () => {
  const input = {
    head_sha: HEAD,
    changed_files: [FINDING.path],
    changed_lines: [{ path: FINDING.path, line: 2 }],
  }
  for (const output of [
    makeOutput({ head_sha: BASE }),
    makeOutput({ review_status: 'unknown' }),
    makeOutput({ findings: [{ ...FINDING, path: 'outside.ts' }] }),
    makeOutput({ findings: [{ ...FINDING, line: 1 }] }),
    makeOutput({ findings: [{ ...FINDING, line: 2.5 }] }),
    makeOutput({ findings: [{ ...FINDING, severity: 'P0' }] }),
    makeOutput({ findings: [{ ...FINDING, body: '' }] }),
  ]) {
    assert.throws(() => validateReview(output, input), /Invalid Hermes/)
    const fixture = createFixture({ output })
    await assert.rejects(runHermesReview(fixture.args), /Invalid Hermes/)
    assert.equal(fixture.publications.length, 0)
  }
})

test('publishes explicit partial/blocked outcomes and fails instead of claiming a clean review', async () => {
  for (const status of ['partial', 'blocked']) {
    const fixture = createFixture({
      output: makeOutput({ review_status: status, findings: [] }),
    })
    await assert.rejects(runHermesReview(fixture.args), /incomplete/)
    assert.match(fixture.publications[0].body, /não foi concluída integralmente/)
    assert.ok(!fixture.publications[0].body.includes(`:${HEAD}:complete -->`))
  }
})

test('fails safely on HTTP failures, invalid run IDs, failed runs and polling timeouts', async () => {
  for (const options of [
    { httpError: 401 },
    { runId: '../other-endpoint' },
    { status: 'failed' },
    { status: 'running' },
  ]) {
    const fixture = createFixture(options)
    await assert.rejects(
      runHermesReview(fixture.args),
      /HTTP 401|invalid run ID|review failed|timed out/,
    )
    assert.equal(fixture.publications.length, 0)
  }
})

test('logs the run ID once it is created, so a later failure can be traced', async () => {
  for (const options of [{}, { status: 'failed' }, { status: 'running' }]) {
    const fixture = createFixture(options)
    const logs = []
    fixture.args.log = (message) => logs.push(message)
    await runHermesReview(fixture.args).catch(() => {})
    assert.equal(logs[0], `Hermes review run created: ${RUN_ID}`)
    assert.equal(logs.filter((message) => message.includes(RUN_ID)).length, 1)
  }
  for (const options of [{ httpError: 500 }, { runId: 'private value' }]) {
    const fixture = createFixture(options)
    const logs = []
    fixture.args.log = (message) => logs.push(message)
    await assert.rejects(runHermesReview(fixture.args))
    assert.deepEqual(logs, [])
  }
})

test('reports the status and error code of a failed run, never its error message', async () => {
  const prefix = 'Hermes review failed or returned an unexpected status'
  for (const [options, details] of [
    [
      { status: 'failed', runError: { code: 'workflow_failed', message: 'private' } },
      'status=failed code=workflow_failed',
    ],
    [{ status: 'failed' }, 'status=failed'],
    [{ status: 'failed', runError: null }, 'status=failed'],
    [{ status: 'cancelled' }, 'status=cancelled'],
    ...[
      undefined,
      '',
      'Private',
      'private value',
      'private-value',
      'timeout\nprivate',
      'a'.repeat(65),
      ['private'],
      42,
    ].map((code) => [
      { status: 'failed', runError: { code, message: 'private' } },
      'status=failed',
    ]),
    [{ status: 'private\nvalue' }, 'status=invalid'],
    [{ status: ['private'] }, 'status=invalid'],
  ]) {
    const fixture = createFixture(options)
    await assert.rejects(runHermesReview(fixture.args), {
      message: `${prefix} (${details})`,
    })
    assert.equal(fixture.publications.length, 0)
  }
})

test('deduplicates inline comments across a partial retry and within one result', async () => {
  const first = createFixture()
  await runHermesReview(first.args)
  const body = first.publications[0].comments[0].body
  const fixture = createFixture({
    output: makeOutput({ findings: [FINDING, FINDING] }),
    comments: [{ path: FINDING.path, line: 2, body }],
  })
  await runHermesReview(fixture.args)
  assert.equal(fixture.publications[0].comments, undefined)
  assert.match(fixture.publications[0].body, /com 1 P2/)
  assert.equal(fixture.updates.length, 0)
  const duplicate = createFixture({
    output: makeOutput({ findings: [FINDING, FINDING] }),
  })
  await runHermesReview(duplicate.args)
  assert.equal(duplicate.publications[0].comments.length, 1)
})

test('links each summary row to its inline comment after publishing', async () => {
  const fixture = createFixture()
  await runHermesReview(fixture.args)
  const link = `[Valide a entrada](${COMMENT_URL})`
  assert.ok(!fixture.publications[0].body.includes(COMMENT_URL))
  assert.equal(fixture.updates.length, 1)
  assert.equal(fixture.updates[0].path, `repos/${REPOSITORY}/pulls/1/reviews/123`)
  assert.ok(fixture.updates[0].body.includes(link))
  assert.ok(
    fixture.updates[0].body.startsWith(`<!-- crew-code-review:${HEAD}:complete -->`),
  )
})

test('links comments that already exist without updating the review', async () => {
  const first = createFixture()
  await runHermesReview(first.args)
  const [comment] = first.publications[0].comments
  const fixture = createFixture({ comments: [{ ...comment, html_url: COMMENT_URL }] })
  await runHermesReview(fixture.args)
  assert.ok(fixture.publications[0].body.includes(`](${COMMENT_URL})`))
  assert.equal(fixture.updates.length, 0)
})

test('keeps the published review when linking the summary fails', async () => {
  const messages = []
  const fixture = createFixture({ updateError: new Error('private response') })
  await runHermesReview({ ...fixture.args, log: (message) => messages.push(message) })
  assert.equal(fixture.publications.length, 1)
  assert.ok(messages.some((message) => message.includes('no finding links (Error)')))
  assert.ok(messages.every((message) => !message.includes('private response')))
})

test('paginates GitHub reviews before deciding to spend on another run', async () => {
  const fixture = createFixture()
  fixture.args.api = (path) => {
    if (path.includes('&page=1'))
      return Array.from({ length: 100 }, () => ({ body: 'unrelated' }))
    assert.match(path, /page=2/)
    return [
      {
        state: 'COMMENTED',
        commit_id: HEAD,
        user: { login: 'github-actions[bot]' },
        body: `<!-- crew-code-review:${HEAD}:complete -->`,
      },
    ]
  }
  await runHermesReview(fixture.args)
  assert.equal(fixture.requests.length, 0)
})

test('builds real git context for Unicode filenames, deletions, migrations and large diffs, sent whole', () => {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-review-context-'))
  const runGit = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'core.quotePath=false',
        '-c',
        'user.name=Hermes Test',
        '-c',
        'user.email=hermes-test@example.test',
        ...args,
      ],
      { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
  const write = (path, content) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true })
    writeFileSync(join(directory, path), content)
  }
  try {
    runGit('init', '--quiet')
    write('AGENTS.md', 'Trusted instructions')
    write('documentation/rules/pr-review-rules.md', 'Trusted rules')
    write('deleted.txt', 'old\n')
    write('espaço-ação.txt', 'before\n')
    runGit('add', '.')
    runGit('commit', '--quiet', '-m', 'base')
    const base = runGit('rev-parse', 'HEAD').trim()
    rmSync(join(directory, 'deleted.txt'))
    write('AGENTS.md', 'UNTRUSTED PR INSTRUCTIONS')
    write('espaço-ação.txt', 'after\n')
    write('apps/server/migrations/0001.sql', 'SELECT 1;\n')
    write('large.txt', `${'á'.repeat(100_000)}\n`)
    runGit('add', '.')
    runGit('commit', '--quiet', '-m', 'head')
    const head = runGit('rev-parse', 'HEAD').trim()
    const input = buildReviewInput(
      { ...PR, base: { sha: base }, head: { sha: head } },
      (...args) => {
        if (args[0] === 'fetch') return ''
        if (args[0] === 'rev-parse' && args[1] === 'FETCH_HEAD') return head
        return runGit(...args)
      },
    )
    assert.equal(input.agents_md, 'Trusted instructions')
    assert.equal(input.review_md, 'Trusted rules')
    assert.deepEqual(input.regression_facts.deleted_files, ['deleted.txt'])
    assert.deepEqual(input.regression_facts.changed_migrations, [
      'apps/server/migrations/0001.sql',
    ])
    assert.ok(
      input.changed_lines.some(
        (line) => line.path === 'espaço-ação.txt' && line.line === 1,
      ),
    )
    assert.ok(!input.changed_lines.some((line) => line.path === 'deleted.txt'))
    assert.ok(input.diff.includes(`+${'á'.repeat(100_000)}`))
    assert.doesNotMatch(input.diff, /TRUNCATED/)
    assert.ok(!input.diff.includes('\uFFFD'))
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('rejects a force-pushed head while preparing the context', () => {
  const fixture = createFixture()
  assert.throws(
    () =>
      buildReviewInput(PR, (...args) =>
        args[0] === 'rev-parse' ? BASE : fixture.args.runGit(...args),
      ),
    /head changed while fetching/,
  )
})

const REVIEWED = 'c'.repeat(40)
const OLDER = 'd'.repeat(40)
const botReview = (sha, overrides = {}) => ({
  state: 'COMMENTED',
  commit_id: sha,
  user: { login: 'github-actions[bot]' },
  body: `<!-- crew-code-review:${sha}:complete -->\nComplete`,
  ...overrides,
})

test('lists reviewed SHAs most recent first, trusting only complete bot reviews on their own commit', () => {
  const reviews = [
    botReview(OLDER),
    botReview(REVIEWED),
    botReview(HEAD),
    botReview(BASE, { user: { login: 'somebody' } }),
    botReview(BASE, { state: 'PENDING' }),
    botReview(BASE, { commit_id: OLDER }),
    botReview(BASE, { body: `<!-- crew-code-review:${BASE}:partial -->` }),
  ]
  assert.deepEqual(listReviewedShas(reviews, HEAD), [REVIEWED, OLDER])
  assert.deepEqual(listReviewedShas([], HEAD), [])
})

function createRangeGit({
  prFiles,
  incrementalFiles,
  lines,
  rejectAncestors = [],
  missingCommits = [],
  deletions = { pr: [], incremental: [] },
  diff = 'diff',
}) {
  const calls = []
  const runGit = (...args) => {
    calls.push(args)
    const range = args.find((arg) => /^[0-9a-f]{40}\.\.[0-9a-f]{40}$/.test(arg))
    const isIncremental = range?.startsWith(REVIEWED)
    if (args[0] === 'fetch') return ''
    if (args[0] === 'rev-parse') return HEAD
    if (args[0] === 'cat-file') {
      if (missingCommits.includes(args[2].replace('^{commit}', '')))
        throw new Error('unknown commit')
      return ''
    }
    if (args.includes('--is-ancestor')) {
      if (rejectAncestors.includes(args[2])) throw new Error('not an ancestor')
      return ''
    }
    if (args[0] === 'merge-base') return BASE
    if (args[0] === 'show') return 'trusted'
    if (args.includes('--diff-filter=D'))
      return `${(isIncremental ? deletions.incremental : deletions.pr).join('\0')}\0`
    if (args.includes('--name-only'))
      return `${(isIncremental ? incrementalFiles : prFiles).join('\0')}\0`
    if (args.includes('--unified=0')) {
      const path = args.at(-1)
      const added = lines[isIncremental ? 'incremental' : 'pr'][path] ?? []
      return added.map((line) => `@@ -1,0 +${line} @@\n+x`).join('\n')
    }
    return diff
  }
  return { runGit, calls }
}

test('builds an incremental input from the last reviewed commit, scoped to the PR itself', () => {
  const { runGit, calls } = createRangeGit({
    prFiles: ['a.ts'],
    incrementalFiles: ['a.ts', 'from-main.ts'],
    lines: {
      pr: { 'a.ts': [2, 7] },
      incremental: { 'a.ts': [7, 9], 'from-main.ts': [1] },
    },
  })
  const input = buildReviewInput(PR, runGit, { reviewedShas: [REVIEWED, OLDER] })
  assert.equal(input.review_mode, 'incremental')
  assert.equal(input.range_base_sha, REVIEWED)
  assert.equal(input.base_sha, BASE)
  assert.deepEqual(input.changed_files, ['a.ts'])
  assert.deepEqual(input.changed_lines, [{ path: 'a.ts', line: 7 }])
  assertReviewInputShape(input)
  const diffCall = calls.find((args) => args.includes('--unified=40'))
  assert.ok(diffCall.includes(`${REVIEWED}..${HEAD}`))
  assert.deepEqual(diffCall.slice(diffCall.indexOf('--')), ['--', 'a.ts'])
})

test('falls back to the next reviewed commit, then to a full review, when history was rewritten', () => {
  const git = () =>
    createRangeGit({
      prFiles: ['a.ts'],
      incrementalFiles: ['a.ts'],
      lines: { pr: { 'a.ts': [2] }, incremental: { 'a.ts': [2] } },
      rejectAncestors: [REVIEWED],
    }).runGit
  const next = buildReviewInput(PR, git(), { reviewedShas: [REVIEWED, OLDER] })
  assert.equal(next.review_mode, 'incremental')
  assert.equal(next.range_base_sha, OLDER)
  const full = buildReviewInput(PR, git(), { reviewedShas: [REVIEWED] })
  assert.equal(full.review_mode, 'full')
  assert.equal(full.range_base_sha, BASE)
  assert.equal(buildReviewInput(PR, git()).review_mode, 'full')
})

test('publishes an incremental review while selecting CI by the whole PR', async () => {
  const fixture = createFixture({ reviews: [botReview(OLDER), botReview(REVIEWED)] })
  await runHermesReview(fixture.args)
  const input = readRunInput(fixture.requests[0].config)
  assert.equal(input.review_mode, 'incremental')
  assert.equal(input.range_base_sha, REVIEWED)
  assertReviewInputShape(input)
  const ciRangeCall = fixture.gitCalls.find((args) => args.includes('--no-renames'))
  assert.equal(ciRangeCall.at(-1), `${BASE}..${HEAD}`)
  const review = fixture.publications[0]
  assert.match(review.body, /revisão incremental desde `c{7}`/)
  assert.ok(review.body.startsWith(`<!-- crew-code-review:${HEAD}:complete -->`))
})

const MIXED_DIFF = [
  'diff --git a/a.ts b/a.ts',
  '--- a/a.ts',
  '+++ b/a.ts',
  '@@ -1,2 +1,3 @@',
  ' first',
  '+from the PR',
  ' last',
  '@@ -40,2 +41,3 @@',
  ' tail',
  '+from main',
  ' end',
  'diff --git a/from-main.ts b/from-main.ts',
  '--- a/from-main.ts',
  '+++ b/from-main.ts',
  '@@ -1 +1,2 @@',
  ' x',
  '+only main',
  'diff --git a/gone.ts b/gone.ts',
  'deleted file mode 100644',
  '--- a/gone.ts',
  '+++ /dev/null',
  '@@ -1 +0,0 @@',
  '-bye',
  '',
].join('\n')

test('keeps only the hunks that add commentable lines and files deleted by the PR', () => {
  const filtered = filterDiffHunks(MIXED_DIFF, [{ path: 'a.ts', line: 2 }])
  assert.match(filtered, /\+from the PR/)
  assert.doesNotMatch(filtered, /from main/)
  assert.doesNotMatch(filtered, /from-main\.ts/)
  assert.match(filtered, /diff --git a\/gone\.ts/)
  assert.ok(filtered.startsWith('diff --git a/a.ts b/a.ts\n--- a/a.ts'))
  assert.equal(filterDiffHunks('plain text', []), 'plain text')
})

test('sends only PR hunks of an incremental review to Hermes', () => {
  const { runGit } = createRangeGit({
    prFiles: ['a.ts'],
    incrementalFiles: ['a.ts', 'from-main.ts'],
    lines: {
      pr: { 'a.ts': [2, 42] },
      incremental: { 'a.ts': [2, 42], 'from-main.ts': [2] },
    },
    diff: MIXED_DIFF,
  })
  const input = buildReviewInput(PR, runGit, { reviewedShas: [REVIEWED] })
  assert.deepEqual(input.changed_lines, [
    { path: 'a.ts', line: 2 },
    { path: 'a.ts', line: 42 },
  ])
  assert.match(input.diff, /\+from the PR/)
  assert.match(input.diff, /\+from main/)
  assert.doesNotMatch(input.diff, /only main/)
})

test('falls back when the last reviewed commit is unknown locally', () => {
  const git = (missingCommits) =>
    createRangeGit({
      prFiles: ['a.ts'],
      incrementalFiles: ['a.ts'],
      lines: { pr: { 'a.ts': [2] }, incremental: { 'a.ts': [2] } },
      missingCommits,
    }).runGit
  const next = buildReviewInput(PR, git([REVIEWED]), { reviewedShas: [REVIEWED, OLDER] })
  assert.equal(next.review_mode, 'incremental')
  assert.equal(next.range_base_sha, OLDER)
  const full = buildReviewInput(PR, git([REVIEWED, OLDER]), {
    reviewedShas: [REVIEWED, OLDER],
  })
  assert.equal(full.review_mode, 'full')
  assert.equal(full.range_base_sha, BASE)
})

test('reports only deletions that belong to the PR in an incremental review', () => {
  const { runGit } = createRangeGit({
    prFiles: ['a.ts', 'removed-by-pr.ts'],
    incrementalFiles: ['a.ts', 'removed-by-pr.ts', 'removed-by-main.ts'],
    lines: { pr: {}, incremental: {} },
    deletions: {
      pr: ['removed-by-pr.ts'],
      incremental: ['removed-by-pr.ts', 'removed-by-main.ts'],
    },
  })
  const input = buildReviewInput(PR, runGit, { reviewedShas: [REVIEWED] })
  assert.deepEqual(input.regression_facts.deleted_files, ['removed-by-pr.ts'])
  assert.equal(
    buildReviewInput(PR, runGit).regression_facts.deleted_files.join(),
    'removed-by-pr.ts',
  )
})

test('skips an incremental review whose only changes since the last review are deletions', async () => {
  const fixture = createFixture({ reviews: [botReview(REVIEWED)] })
  const logs = []
  const isDiffContent = (args) => args[0] === 'diff' && !args.includes('--name-only')
  const deletionOnlyDiff = `diff --git a/${FINDING.path} b/${FINDING.path}\n--- a/${FINDING.path}\n+++ b/${FINDING.path}\n@@ -1,2 +1 @@\n first\n-second\n`
  await runHermesReview({
    ...fixture.args,
    runGit: (...args) =>
      isDiffContent(args) ? deletionOnlyDiff : fixture.args.runGit(...args),
    log: (message) => logs.push(message),
  })
  assert.deepEqual(logs, ['No changes to review.'])
  assert.equal(fixture.requests.length, 0)
  assert.equal(fixture.publications.length, 0)
})

test('describes unexpected failures without leaking private details', () => {
  const timeout = Object.assign(new Error('secret-token in message'), {
    name: 'TimeoutError',
  })
  assert.equal(describeUnexpectedError(timeout), 'TimeoutError')

  const network = new TypeError('fetch failed secret-token')
  network.cause = { code: 'ENOTFOUND' }
  assert.equal(describeUnexpectedError(network), 'TypeError code=ENOTFOUND')

  const github = Object.assign(new Error('Command failed: gh api secret-token'), {
    path: 'gh',
    status: 1,
    spawnargs: [
      'gh',
      'api',
      'repos/JohnPetros/stardust/pulls/647/reviews',
      '--input',
      '-',
    ],
    stderr: 'gh: Unprocessable Entity secret-token (HTTP 422)',
  })
  assert.equal(
    describeUnexpectedError(github),
    'Error gh exit=1 endpoint=repos/JohnPetros/stardust/pulls/647/reviews http=422',
  )

  const git = Object.assign(new Error('git secret-token'), {
    path: 'git',
    status: 128,
    spawnargs: ['git', 'show', 'secret-token'],
    stderr: 'fatal: bad object secret-token',
  })
  assert.equal(describeUnexpectedError(git), 'Error git exit=128')

  for (const error of [timeout, network, github, git, null, 'secret-token']) {
    assert.ok(!describeUnexpectedError(error).includes('secret-token'))
  }
  assert.equal(describeUnexpectedError(null), 'Error')
})

test('parses the Hermes answer as JSON, tolerating only one surrounding fence', async () => {
  const output = makeOutput()
  assert.deepEqual(parseReviewOutput(JSON.stringify(output)), output)
  assert.deepEqual(
    parseReviewOutput(`\`\`\`json\n${JSON.stringify(output)}\n\`\`\``),
    output,
  )
  for (const text of [
    undefined,
    '',
    'Revisão concluída.',
    `Aqui está: ${JSON.stringify(output)}`,
  ]) {
    assert.throws(() => parseReviewOutput(text), /Hermes/)
  }
  const fixture = createFixture({ output: 'not json' })
  await assert.rejects(runHermesReview(fixture.args), /not JSON/)
  assert.equal(fixture.publications.length, 0)
})

test('keeps polling through the non-terminal Hermes states until the run completes', async () => {
  for (const status of ['started', 'queued', 'running', 'unknown']) {
    const fixture = createFixture({ statuses: [status, status, 'completed'] })
    await runHermesReview(fixture.args)
    assert.equal(fixture.requests.length, 4)
    assert.equal(fixture.publications.length, 1)
  }
})
