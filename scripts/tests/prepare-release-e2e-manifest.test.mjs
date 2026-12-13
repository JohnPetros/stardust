import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  buildGithubOutputs,
  buildManifest,
  classifyPullRequests,
  extractPrdRequirementIds,
  parseAffectedRequirements,
  prepareManifest,
  resolvePrdPath,
} from '../prepare-release-e2e-manifest.mjs'

const REPOSITORY = 'JohnPetros/stardust'
const SERVER_URL = 'https://github.com'
const HEAD = 'b'.repeat(40)
const BASE = 'a'.repeat(40)
const MILESTONE_URL = (number) => `${SERVER_URL}/${REPOSITORY}/milestone/${number}`
const PRD_URL = (path) => `${SERVER_URL}/${REPOSITORY}/blob/main/${path}`
const GALAXY_PRD = 'documentation/prds/space/galaxy-page-prd.md'
const GALAXY_PRD_MARKDOWN = [
  '# PRD',
  '## Requisitos de produto',
  ...Array.from(
    { length: 8 },
    (_, index) => `#### RP-0${index + 1} — Requisito ${index + 1}\n\nTexto com RP-99.`,
  ),
  '#### RP-10 — Décimo',
  '#### RP-12 — Décimo segundo',
  '### JN-01 — Jornada',
].join('\n\n')

function pullRequestBody({
  prd = 'documentation/prds/space/galaxy-page-prd.md',
  milestones = [11],
  requirements = ['- `RP-01` — requisito.'],
  notApplicable = false,
} = {}) {
  const lines = ['## Objetivo', '', 'Texto.', '', '## PRD', '']
  if (notApplicable) lines.push('Não aplicável — alteração exclusivamente técnica.')
  else {
    lines.push(prd)
    for (const number of milestones) lines.push(MILESTONE_URL(number))
  }
  if (!notApplicable) lines.push('', '## Requisitos afetados', '', ...requirements)
  lines.push('', '## Issues relacionadas', '', 'Nenhuma.')
  return lines.join('\n')
}

function releaseBody({ milestones = [11], withoutPrd = [] } = {}) {
  return [
    '## Resumo',
    '',
    '## PRDs afetados',
    '',
    ...milestones.map((number) => `- [Milestone ${number}](${MILESTONE_URL(number)})`),
    '',
    '## PRs sem PRD',
    '',
    ...(withoutPrd.length ? withoutPrd.map((number) => `- #${number}`) : ['Nenhum.']),
    '',
    '## Validação',
    '',
  ].join('\n')
}

function createFixture({
  title = 'Release v1.2.0',
  headRef = 'release/v1.2.0',
  baseRef = 'production',
  body = releaseBody(),
  pullRequests = [
    {
      number: 101,
      body: pullRequestBody({ requirements: ['- `RP-01` a `RP-03` — a.'] }),
    },
    {
      number: 102,
      body: pullRequestBody({ requirements: ['- `RP-03` e `RP-04` — b.', '- `JN-01`.'] }),
    },
  ],
  milestones = {
    11: {
      title: 'Página de Espaço',
      html_url: MILESTONE_URL(11),
      description: PRD_URL(GALAXY_PRD),
    },
  },
  prds = { [GALAXY_PRD]: GALAXY_PRD_MARKDOWN },
  totalCommits,
  aheadBy,
  unassociated = 0,
} = {}) {
  const commits = pullRequests.map((_pull, index) => ({
    sha: String(index + 1).padStart(40, 'c'),
    html_url: `https://github.com/${REPOSITORY}/commit/${index + 1}`,
    commit: { message: `commit ${index + 1}` },
  }))
  for (let index = 0; index < unassociated; index += 1) {
    commits.push({
      sha: String(900 + index).padStart(40, 'd'),
      html_url: 'https://github.com/x',
      commit: { message: 'direct commit' },
    })
  }
  const calls = []
  const api = (path) => {
    calls.push(path)
    if (path.includes('/compare/')) {
      const query = new URLSearchParams(path.split('?')[1] ?? '')
      const perPage = Number(query.get('per_page') ?? commits.length)
      const page = Number(query.get('page') ?? 1)
      return {
        ahead_by: aheadBy ?? commits.length,
        total_commits: totalCommits ?? commits.length,
        commits: commits.slice((page - 1) * perPage, page * perPage),
      }
    }
    const pulls = path.match(/commits\/(\w+)\/pulls$/)
    if (pulls) {
      const index = commits.findIndex((commit) => commit.sha === pulls[1])
      const pull = pullRequests[index]
      if (!pull) return []
      return [
        {
          number: pull.number,
          html_url: `https://github.com/${REPOSITORY}/pull/${pull.number}`,
          title: `PR ${pull.number}`,
          body: pull.body,
          merged_at: '2026-11-01T00:00:00Z',
          base: { ref: 'main' },
        },
      ]
    }
    const milestone = path.match(/milestones\/(\d+)$/)
    if (milestone) return milestones[milestone[1]]
    throw new Error(`Unexpected API call: ${path}`)
  }
  const readPrd = (path, ref) => {
    assert.equal(ref, HEAD)
    if (!(path in prds)) throw new Error('missing')
    return prds[path]
  }
  const event = {
    pull_request: {
      number: 500,
      title,
      body,
      head: { ref: headRef, sha: HEAD },
      base: { ref: baseRef, sha: BASE },
    },
  }
  const logs = []
  const env = { REPOSITORY, SERVER_URL }
  return {
    calls,
    logs,
    run: () =>
      prepareManifest({ event, env, api, readPrd, log: (line) => logs.push(line) }),
  }
}

test('parses single IDs, lists, "e" lists and ranges in the affected requirements', () => {
  assert.deepEqual(
    parseAffectedRequirements(
      [
        '- `RP-01` a `RP-03` — carregamento.',
        '- `RP-04` e `RP-05` — progressão.',
        '- `RP-07`, `RP-09` e `RP-10` — outros.',
        '- `JN-01` a `JN-08` — jornadas.',
        '- `RF-01` — requisito da Spec.',
        '- `RP-12` — texto citando RP-99 na descrição.',
      ].join('\n'),
    ),
    ['RP-01', 'RP-02', 'RP-03', 'RP-04', 'RP-05', 'RP-07', 'RP-09', 'RP-10', 'RP-12'],
  )
})

test('keeps zero padding in ranges and tolerates CRLF and duplicates', () => {
  assert.deepEqual(
    parseAffectedRequirements('- `RP-08` a `RP-10`.\r\n- RP-09 e RP-10\r\n'),
    ['RP-08', 'RP-09', 'RP-10'],
  )
  assert.deepEqual(parseAffectedRequirements('- `RP-A1` e `RP-B.2`'), ['RP-A1', 'RP-B.2'])
})

test('rejects a reversed or oversized requirement range', () => {
  assert.throws(
    () => parseAffectedRequirements('- `RP-05` a `RP-01`'),
    /Invalid requirement range/,
  )
  assert.throws(
    () => parseAffectedRequirements('- `RP-001` a `RP-900`'),
    /Invalid requirement range/,
  )
})

test('extracts only the RP headings of the PRD', () => {
  assert.deepEqual(extractPrdRequirementIds(GALAXY_PRD_MARKDOWN), [
    'RP-01',
    'RP-02',
    'RP-03',
    'RP-04',
    'RP-05',
    'RP-06',
    'RP-07',
    'RP-08',
    'RP-10',
    'RP-12',
  ])
})

test('resolves the canonical PRD path from the milestone description', () => {
  assert.equal(resolvePrdPath(PRD_URL(GALAXY_PRD), REPOSITORY), GALAXY_PRD)
  assert.equal(
    resolvePrdPath(
      `PRD:\n${SERVER_URL}/${REPOSITORY}/blob/${HEAD}/${GALAXY_PRD}\n`,
      REPOSITORY,
    ),
    GALAXY_PRD,
  )
  for (const description of [
    '',
    null,
    'sem link',
    PRD_URL('documentation/features/x/spec.md'),
    `https://github.com/Other/repo/blob/main/${GALAXY_PRD}`,
    `${PRD_URL(GALAXY_PRD)} ${PRD_URL('documentation/prds/space/other-prd.md')}`,
  ]) {
    assert.throws(
      () => resolvePrdPath(description, REPOSITORY),
      /exactly one canonical PRD/,
    )
  }
})

test('builds the manifest with the intersection of PR requirements and PRD headings', () => {
  const fixture = createFixture()
  const manifest = fixture.run()
  assert.equal(manifest.version, 'v1.2.0')
  assert.equal(manifest.head_sha, HEAD)
  assert.equal(manifest.base_sha, BASE)
  assert.equal(manifest.pull_request, 500)
  assert.deepEqual(manifest.pull_requests_without_prd, [])
  assert.deepEqual(manifest.milestones, [
    {
      number: 11,
      title: 'Página de Espaço',
      url: MILESTONE_URL(11),
      prd_path: GALAXY_PRD,
      prd_url: `${SERVER_URL}/${REPOSITORY}/blob/${HEAD}/${GALAXY_PRD}`,
      source_pull_requests: [101, 102],
      affected_requirements: ['RP-01', 'RP-02', 'RP-03', 'RP-04'],
    },
  ])
  assert.deepEqual(buildGithubOutputs(manifest), {
    'has-prds': 'true',
    milestones: JSON.stringify([
      {
        number: 11,
        title: 'Página de Espaço',
        url: MILESTONE_URL(11),
        prd_path: GALAXY_PRD,
        prd_url: `${SERVER_URL}/${REPOSITORY}/blob/${HEAD}/${GALAXY_PRD}`,
        affected_requirements: ['RP-01', 'RP-02', 'RP-03', 'RP-04'],
      },
    ]),
    version: 'v1.2.0',
  })
})

test('drops IDs that are not headings of the PRD and keeps the PR that still has some', () => {
  const manifest = createFixture({
    pullRequests: [
      {
        number: 101,
        body: pullRequestBody({ requirements: ['- `RP-02` e `RP-99` — a.'] }),
      },
    ],
  }).run()
  assert.deepEqual(manifest.milestones[0].affected_requirements, ['RP-02'])
})

test('fails when a milestone PR keeps no requirement after the intersection', () => {
  for (const requirements of [
    ['- `RP-99` — fora do PRD.'],
    ['- `JN-01` — só jornada.'],
    [],
  ]) {
    assert.throws(
      () =>
        createFixture({
          pullRequests: [
            { number: 101, body: pullRequestBody({ requirements: ['- `RP-01`.'] }) },
            { number: 102, body: pullRequestBody({ requirements }) },
          ],
        }).run(),
      /PR #102 has no affected RP-\* requirement that exists in the PRD of milestone 11/,
    )
  }
})

test('records PRs without PRD and unassociated commits, and runs without milestones', () => {
  const fixture = createFixture({
    body: releaseBody({ milestones: [], withoutPrd: [101] }),
    pullRequests: [{ number: 101, body: pullRequestBody({ notApplicable: true }) }],
    unassociated: 2,
  })
  const manifest = fixture.run()
  assert.deepEqual(manifest.milestones, [])
  assert.deepEqual(manifest.pull_requests_without_prd, [101])
  assert.equal(manifest.unassociated_commits.length, 2)
  assert.match(
    fixture.logs.join('\n'),
    /2 commit\(s\) without an associated pull request/,
  )
  assert.equal(buildGithubOutputs(manifest)['has-prds'], 'false')
  assert.equal(buildGithubOutputs(manifest).milestones, '[]')
})

test('rejects invalid release titles and branches', () => {
  assert.throws(
    () => createFixture({ title: 'Release 1.2.0' }).run(),
    /Invalid release pull request title/,
  )
  assert.throws(
    () => createFixture({ title: 'release v1.2.0' }).run(),
    /Invalid release pull request title/,
  )
  assert.throws(
    () => createFixture({ headRef: 'release/v1.2.1' }).run(),
    /requires release\/v1\.2\.0 -> production/,
  )
  assert.throws(
    () => createFixture({ baseRef: 'main' }).run(),
    /requires a release branch -> production/,
  )
})

test('rejects an empty or incomplete compare range', () => {
  assert.throws(() => createFixture({ aheadBy: 0 }).run(), /no commits from main/)
  assert.throws(
    () => createFixture({ totalCommits: 300 }).run(),
    /returned 2 of 300 commits; refusing an incomplete manifest/,
  )
})

test('pages through a compare range larger than one response', () => {
  const fixture = createFixture({
    body: releaseBody({ milestones: [], withoutPrd: [101] }),
    pullRequests: [{ number: 101, body: pullRequestBody({ notApplicable: true }) }],
    unassociated: 260,
  })
  const manifest = fixture.run()
  const compareCalls = fixture.calls.filter((call) => call.includes('/compare/'))
  assert.equal(compareCalls.length, 3)
  assert.match(compareCalls[2], /per_page=100&page=3$/)
  assert.deepEqual(manifest.pull_requests_without_prd, [101])
  assert.equal(manifest.unassociated_commits.length, 260)
})

test('rejects when no merged pull request is associated with the commits', () => {
  assert.throws(
    () => createFixture({ pullRequests: [], unassociated: 1 }).run(),
    /No merged pull requests could be associated/,
  )
})

test('rejects PRs without a PRD classification and PRs mixing a milestone with Não aplicável', () => {
  assert.throws(
    () =>
      createFixture({
        pullRequests: [{ number: 101, body: '## Objetivo\n\nSem seção PRD.' }],
      }).run(),
    /PR #101 has no unambiguous ## PRD classification/,
  )
  const mixed = `## PRD\n\nNão aplicável — técnico.\n${MILESTONE_URL(11)}\n`
  assert.throws(
    () => createFixture({ pullRequests: [{ number: 101, body: mixed }] }).run(),
    /PR #101 mixes milestone URLs with Não aplicável/,
  )
})

test('classifies PRs and reports every classification error together', () => {
  assert.throws(
    () =>
      classifyPullRequests(
        [
          { number: 1, body: '' },
          { number: 2, body: `## PRD\n\nNão aplicável\n${MILESTONE_URL(3)}` },
        ],
        { serverUrl: SERVER_URL, repository: REPOSITORY },
      ),
    (error) => /PR #1 has no/.test(error.message) && /PR #2 mixes/.test(error.message),
  )
  const result = classifyPullRequests(
    [
      { number: 1, body: `## PRD\n\n${MILESTONE_URL(3)}\n${MILESTONE_URL(4)}\n` },
      { number: 2, body: '## PRD\n\n- Não aplicável — técnico.' },
    ],
    { serverUrl: SERVER_URL, repository: REPOSITORY },
  )
  assert.deepEqual([...result.milestones.keys()], [3, 4])
  assert.deepEqual(result.withoutPrd, [2])
})

test('rejects a release body that diverges from the included PRs', () => {
  assert.throws(
    () => createFixture({ body: releaseBody({ milestones: [11, 12] }) }).run(),
    /PRD declaration does not match included PRs: declared=\[11,12\], derived=\[11\]/,
  )
  assert.throws(
    () => createFixture({ body: releaseBody({ milestones: [] }) }).run(),
    /PRD declaration does not match/,
  )
  assert.throws(
    () => createFixture({ body: releaseBody({ withoutPrd: [77] }) }).run(),
    /PRs sem PRD declaration does not match included PRs/,
  )
})

test('rejects a release with 11 PRDs before reading milestones', () => {
  const numbers = Array.from({ length: 11 }, (_, index) => index + 1)
  const fixture = createFixture({
    body: releaseBody({ milestones: numbers }),
    pullRequests: numbers.map((number) => ({
      number: 100 + number,
      body: pullRequestBody({ milestones: [number] }),
    })),
  })
  assert.throws(() => fixture.run(), /declares 11 PRDs; the safe limit is 10/)
  assert.equal(
    fixture.calls.some((path) => path.includes('/milestones/')),
    false,
  )
})

test('accepts exactly 10 PRDs', () => {
  const numbers = Array.from({ length: 10 }, (_, index) => index + 1)
  const manifest = createFixture({
    body: releaseBody({ milestones: numbers }),
    pullRequests: numbers.map((number) => ({
      number: 100 + number,
      body: pullRequestBody({ milestones: [number] }),
    })),
    milestones: Object.fromEntries(
      numbers.map((number) => [
        number,
        {
          title: `M${number}`,
          html_url: MILESTONE_URL(number),
          description: PRD_URL(GALAXY_PRD),
        },
      ]),
    ),
  }).run()
  assert.equal(manifest.milestones.length, 10)
})

test('rejects a milestone whose URL does not match the declared one', () => {
  assert.throws(
    () =>
      createFixture({
        milestones: {
          11: {
            title: 'x',
            html_url: 'https://github.com/Other/repo/milestone/11',
            description: PRD_URL(GALAXY_PRD),
          },
        },
      }).run(),
    /Milestone 11 resolved to unexpected URL/,
  )
})

test('rejects a milestone without a canonical PRD or with an unreadable PRD', () => {
  assert.throws(
    () =>
      createFixture({
        milestones: {
          11: { title: 'x', html_url: MILESTONE_URL(11), description: 'sem PRD' },
        },
      }).run(),
    /exactly one canonical PRD/,
  )
  assert.throws(
    () => createFixture({ prds: {} }).run(),
    /could not be read at the release head/,
  )
  assert.throws(
    () => createFixture({ prds: { [GALAXY_PRD]: '# PRD sem requisitos' } }).run(),
    /declares no RP-\* requirement heading/,
  )
})

test('rejects a milestone that affects more than 100 requirements', () => {
  const headings = Array.from(
    { length: 101 },
    (_, index) => `#### RP-${String(index + 1).padStart(3, '0')} — x`,
  ).join('\n')
  assert.throws(
    () =>
      createFixture({
        prds: { [GALAXY_PRD]: headings },
        pullRequests: [
          {
            number: 101,
            body: pullRequestBody({
              requirements: ['- `RP-001` a `RP-099` e `RP-100` e `RP-101`.'],
            }),
          },
        ],
      }).run(),
    /affects 101 requirements; the limit is 100/,
  )
})

test('buildManifest is pure over its input and does not mutate it', () => {
  const input = {
    repository: REPOSITORY,
    pullRequest: {
      number: 500,
      title: 'Release v1.2.0',
      body: releaseBody(),
      headRef: 'release/v1.2.0',
      headSha: HEAD,
      baseRef: 'production',
      baseSha: BASE,
    },
    includedPullRequests: [
      { number: 101, html_url: 'u', title: 't', body: pullRequestBody() },
    ],
    milestones: {
      11: {
        title: 'Página de Espaço',
        html_url: MILESTONE_URL(11),
        description: PRD_URL(GALAXY_PRD),
      },
    },
    prdMarkdownByPath: { [GALAXY_PRD]: GALAXY_PRD_MARKDOWN },
  }
  const snapshot = structuredClone(input)
  const manifest = buildManifest(input)
  assert.deepEqual(input, snapshot)
  assert.deepEqual(manifest.milestones[0].affected_requirements, ['RP-01'])
  assert.deepEqual(manifest.unassociated_commits, [])
})
