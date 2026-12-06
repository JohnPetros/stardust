import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const MAX_PRDS = 10
const MAX_AFFECTED_REQUIREMENTS = 100
const MAX_MILESTONE_TITLE_LENGTH = 200
const RELEASE_TITLE = /^Release v\d+\.\d+\.\d+$/
const PRD_PATH = /^documentation\/prds\/[a-z0-9/-]+-prd\.md$/
const REQUIREMENT_ID = /RP-[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*/g
const NUMERIC_REQUIREMENT_ID = /^RP-(\d+)$/
const RANGE_CONNECTOR = /^\s*(?:a|at[eé]|ao)\s*$/i
const PRD_HEADING_ID =
  /^#{2,6}[ \t]+(RP-[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*)(?=[ \t]|[:—–]|$)/gm

export class ManifestError extends Error {}

function github(path) {
  return JSON.parse(
    execFileSync('gh', ['api', '--header', 'Accept: application/vnd.github+json', path], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  )
}

function githubRaw(path) {
  return execFileSync(
    'gh',
    ['api', '--header', 'Accept: application/vnd.github.raw+json', path],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] },
  )
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalize(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n')
}

// Section body between a `## <title>` heading and the next `## ` heading (or the end).
function readSection(markdown, title) {
  const heading = new RegExp(
    `^## ${escapeRegExp(title)}[ \\t]*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))`,
    'm',
  )
  return heading.exec(normalize(markdown))?.[1] ?? null
}

function expandRange(start, end) {
  const width = start.length
  const from = Number(start)
  const to = Number(end)
  if (to < from || to - from >= MAX_AFFECTED_REQUIREMENTS) {
    throw new ManifestError(`Invalid requirement range: RP-${start} a RP-${end}.`)
  }
  return Array.from({ length: to - from + 1 }, (_, index) =>
    String(from + index).padStart(width, '0'),
  )
}

// The lead of a bullet is what precedes the first dash separating the ID list from the
// description, so IDs quoted inside a description are never read as affected.
function bulletLead(line) {
  const text = line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').replaceAll('`', '')
  const separator = /—|\s[–-]\s/.exec(text)
  return separator ? text.slice(0, separator.index) : text
}

// Reads `RP-*` identifiers from the body of `## Requisitos afetados`. Understands single
// IDs, lists separated by commas or "e", and ranges written as `RP-01 a RP-03`.
// `JN-*` and `RF-*` identifiers are not requirements of the PRD and are ignored.
export function parseAffectedRequirements(sectionBody) {
  const found = []
  for (const line of normalize(sectionBody).split('\n')) {
    const lead = bulletLead(line)
    const matches = [...lead.matchAll(REQUIREMENT_ID)]
    for (let index = 0; index < matches.length; index += 1) {
      const current = matches[index]
      const next = matches[index + 1]
      const startDigits = NUMERIC_REQUIREMENT_ID.exec(current[0])?.[1]
      const endDigits = next && NUMERIC_REQUIREMENT_ID.exec(next[0])?.[1]
      const between = next
        ? lead.slice(current.index + current[0].length, next.index)
        : ''
      if (startDigits && endDigits && RANGE_CONNECTOR.test(between)) {
        for (const digits of expandRange(startDigits, endDigits)) {
          found.push(`RP-${digits}`)
        }
        index += 1
        continue
      }
      found.push(current[0])
    }
  }
  return [...new Set(found)]
}

// Product requirements are the `RP-*` headings of the PRD; IDs cited anywhere else in
// the PRD do not count.
export function extractPrdRequirementIds(prdMarkdown) {
  return [
    ...new Set([...normalize(prdMarkdown).matchAll(PRD_HEADING_ID)].map((m) => m[1])),
  ]
}

// The milestone description carries the blob URL of the canonical PRD.
export function resolvePrdPath(milestoneDescription, repository) {
  const pattern = new RegExp(
    `https://github\\.com/${escapeRegExp(repository)}/blob/(?:main|[0-9a-f]{40})/(documentation/prds/[a-z0-9/-]+-prd\\.md)(?![\\w./-])`,
    'g',
  )
  const paths = [
    ...new Set(
      [...String(milestoneDescription ?? '').matchAll(pattern)].map((m) => m[1]),
    ),
  ]
  if (paths.length !== 1 || !PRD_PATH.test(paths[0])) {
    throw new ManifestError(
      `The milestone description must link exactly one canonical PRD, found ${paths.length}.`,
    )
  }
  return paths[0]
}

export function validateReleaseMetadata({ title, headRef, baseRef }) {
  if (baseRef !== 'production') {
    throw new ManifestError(
      `Release E2E requires a release branch -> production, received ${headRef} -> ${baseRef}.`,
    )
  }
  if (!RELEASE_TITLE.test(title ?? '')) {
    throw new ManifestError(`Invalid release pull request title: ${title}`)
  }
  const version = title.slice('Release '.length)
  if (headRef !== `release/${version}`) {
    throw new ManifestError(
      `Release E2E requires release/${version} -> production, received ${headRef} -> ${baseRef}.`,
    )
  }
  return version
}

function milestonePrefix(serverUrl, repository) {
  return `${String(serverUrl).replace(/\/$/, '')}/${repository}/milestone/`
}

// Classifies the `## PRD` section of every included PR, like the previous release gate.
export function classifyPullRequests(pullRequests, { serverUrl, repository }) {
  const prefix = milestonePrefix(serverUrl, repository)
  const milestonePattern = new RegExp(`${escapeRegExp(prefix)}(\\d+)`, 'g')
  const milestones = new Map()
  const withoutPrd = []
  const errors = []
  for (const pullRequest of pullRequests) {
    const section = readSection(pullRequest.body, 'PRD') ?? ''
    const numbers = [
      ...new Set([...section.matchAll(milestonePattern)].map((m) => Number(m[1]))),
    ].sort((a, b) => a - b)
    const notApplicable = /^\s*(?:[-*]\s*)?N[aã]o aplic[aá]vel\b/im.test(section)
    if (numbers.length > 0 && notApplicable) {
      errors.push(`PR #${pullRequest.number} mixes milestone URLs with Não aplicável.`)
    } else if (numbers.length === 0 && !notApplicable) {
      errors.push(`PR #${pullRequest.number} has no unambiguous ## PRD classification.`)
    } else if (notApplicable) {
      withoutPrd.push(pullRequest.number)
    } else {
      for (const number of numbers) {
        if (!milestones.has(number)) milestones.set(number, new Set())
        milestones.get(number).add(pullRequest.number)
      }
    }
  }
  if (errors.length > 0) throw new ManifestError(errors.join('\n'))
  return { milestones, withoutPrd: withoutPrd.sort((a, b) => a - b) }
}

function verifyDeclarations(releaseBody, classification, { serverUrl, repository }) {
  const prefix = milestonePrefix(serverUrl, repository)
  const milestonePattern = new RegExp(`${escapeRegExp(prefix)}(\\d+)`, 'g')
  const declaredPrds = readSection(releaseBody, 'PRDs afetados') ?? ''
  const declaredMilestones = [
    ...new Set([...declaredPrds.matchAll(milestonePattern)].map((m) => Number(m[1]))),
  ].sort((a, b) => a - b)
  const declaredWithoutPrdSection = readSection(releaseBody, 'PRs sem PRD') ?? ''
  const declaredWithoutPrd = [
    ...new Set(
      [...declaredWithoutPrdSection.matchAll(/(?<![\w/])#(\d+)\b/g)].map((m) =>
        Number(m[1]),
      ),
    ),
  ].sort((a, b) => a - b)
  const derivedMilestones = [...classification.milestones.keys()].sort((a, b) => a - b)
  if (JSON.stringify(declaredMilestones) !== JSON.stringify(derivedMilestones)) {
    throw new ManifestError(
      'Release PRD declaration does not match included PRs: ' +
        `declared=[${declaredMilestones}], derived=[${derivedMilestones}].`,
    )
  }
  if (JSON.stringify(declaredWithoutPrd) !== JSON.stringify(classification.withoutPrd)) {
    throw new ManifestError(
      'Release PRs sem PRD declaration does not match included PRs: ' +
        `declared=[${declaredWithoutPrd}], derived=[${classification.withoutPrd}].`,
    )
  }
  if (derivedMilestones.length > MAX_PRDS) {
    throw new ManifestError(
      `Release declares ${derivedMilestones.length} PRDs; the safe limit is ${MAX_PRDS}.`,
    )
  }
}

function affectedForMilestone(number, pullRequests, prdIds) {
  const prdIdSet = new Set(prdIds)
  const affected = new Set()
  for (const pullRequest of pullRequests) {
    const section = readSection(pullRequest.body, 'Requisitos afetados') ?? ''
    const kept = parseAffectedRequirements(section).filter((id) => prdIdSet.has(id))
    if (kept.length === 0) {
      throw new ManifestError(
        `PR #${pullRequest.number} has no affected RP-* requirement that exists in the PRD of milestone ${number}.`,
      )
    }
    for (const id of kept) affected.add(id)
  }
  if (affected.size > MAX_AFFECTED_REQUIREMENTS) {
    throw new ManifestError(
      `Milestone ${number} affects ${affected.size} requirements; the limit is ${MAX_AFFECTED_REQUIREMENTS}.`,
    )
  }
  return [...affected].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
}

// Pure assembly of the manifest from data already read from GitHub.
//   pullRequest: { number, title, body, headRef, headSha, baseRef, baseSha }
//   includedPullRequests: [{ number, html_url, title, body }]
//   unassociatedCommits: [{ sha, html_url, message }]
//   milestones: { [number]: { title, html_url, description } }
//   prdMarkdownByPath: { [path]: markdown }
export function buildManifest(input) {
  const { repository, serverUrl = 'https://github.com', pullRequest } = input
  const version = validateReleaseMetadata({
    title: pullRequest.title,
    headRef: pullRequest.headRef,
    baseRef: pullRequest.baseRef,
  })
  const included = [...input.includedPullRequests].sort((a, b) => a.number - b.number)
  if (included.length === 0) {
    throw new ManifestError(
      'No merged pull requests could be associated with the release commits.',
    )
  }
  const classification = classifyPullRequests(included, { serverUrl, repository })
  verifyDeclarations(pullRequest.body, classification, { serverUrl, repository })
  const prefix = milestonePrefix(serverUrl, repository)
  const byNumber = new Map(included.map((pr) => [pr.number, pr]))

  const milestones = [...classification.milestones.keys()]
    .sort((a, b) => a - b)
    .map((number) => {
      const milestone = input.milestones?.[number]
      const expectedUrl = `${prefix}${number}`
      if (milestone?.html_url !== expectedUrl) {
        throw new ManifestError(
          `Milestone ${number} resolved to unexpected URL: ${milestone?.html_url}`,
        )
      }
      const prdPath = resolvePrdPath(milestone.description, repository)
      const prdMarkdown = input.prdMarkdownByPath?.[prdPath]
      if (typeof prdMarkdown !== 'string') {
        throw new ManifestError(`PRD ${prdPath} of milestone ${number} was not loaded.`)
      }
      const prdIds = extractPrdRequirementIds(prdMarkdown)
      if (prdIds.length === 0) {
        throw new ManifestError(`PRD ${prdPath} declares no RP-* requirement heading.`)
      }
      const sourcePullRequests = [...classification.milestones.get(number)].sort(
        (a, b) => a - b,
      )
      return {
        number,
        title: String(milestone.title ?? '').slice(0, MAX_MILESTONE_TITLE_LENGTH),
        url: expectedUrl,
        prd_path: prdPath,
        prd_url: `https://github.com/${repository}/blob/${pullRequest.headSha}/${prdPath}`,
        source_pull_requests: sourcePullRequests,
        affected_requirements: affectedForMilestone(
          number,
          sourcePullRequests.map((n) => byNumber.get(n)),
          prdIds,
        ),
      }
    })

  return {
    repository,
    pull_request: pullRequest.number,
    version,
    head_sha: pullRequest.headSha,
    base_sha: pullRequest.baseSha,
    head_branch: pullRequest.headRef,
    base_branch: 'production',
    pull_requests: included.map(({ number, html_url, title }) => ({
      number,
      html_url,
      title,
    })),
    pull_requests_without_prd: classification.withoutPrd,
    unassociated_commits: input.unassociatedCommits ?? [],
    milestones,
  }
}

// The compare endpoint returns at most 250 commits in one response; page through it so
// large releases still get a complete manifest. A short result is still rejected by
// `listIncludedPullRequests`.
const COMPARE_PAGE_SIZE = 100
const COMPARE_MAX_PAGES = 100

function fetchCompare(api, comparePath) {
  const first = api(`${comparePath}?per_page=${COMPARE_PAGE_SIZE}&page=1`)
  const commits = Array.isArray(first.commits) ? [...first.commits] : []
  let page = 1
  while (
    commits.length < first.total_commits &&
    page < COMPARE_MAX_PAGES &&
    (first.commits ?? []).length > 0
  ) {
    page += 1
    const next = api(`${comparePath}?per_page=${COMPARE_PAGE_SIZE}&page=${page}`)
    if (!Array.isArray(next.commits) || next.commits.length === 0) break
    commits.push(...next.commits)
  }
  return { ...first, commits }
}

function listIncludedPullRequests(api, repository, compare) {
  if (!(compare.ahead_by > 0)) {
    throw new ManifestError(
      'The release range contains no commits from main that are absent from production.',
    )
  }
  const returned = Array.isArray(compare.commits) ? compare.commits.length : 0
  if (returned !== compare.total_commits) {
    throw new ManifestError(
      `The compare API returned ${returned} of ${compare.total_commits} commits; refusing an incomplete manifest.`,
    )
  }
  const pullRequests = new Map()
  const unassociated = new Map()
  for (const commit of compare.commits) {
    const pulls = api(`repos/${repository}/commits/${commit.sha}/pulls`)
    const merged = pulls.filter((pull) => pull.merged_at && pull.base?.ref === 'main')
    if (merged.length === 0) {
      unassociated.set(commit.sha, {
        sha: commit.sha,
        html_url: commit.html_url,
        message: commit.commit?.message ?? '',
      })
      continue
    }
    for (const pull of merged) {
      pullRequests.set(pull.number, {
        number: pull.number,
        html_url: pull.html_url,
        title: pull.title,
        body: pull.body ?? '',
      })
    }
  }
  return {
    included: [...pullRequests.values()],
    unassociated: [...unassociated.values()],
  }
}

// Reads GitHub, builds and returns the manifest. `api` and `readPrd` are injected so the
// whole flow runs against a fake GitHub in tests.
export function prepareManifest({
  event,
  env = process.env,
  api = github,
  readPrd = (path, ref) =>
    githubRaw(`repos/${env.REPOSITORY}/contents/${path}?ref=${ref}`),
  log = console.log,
}) {
  const repository = env.REPOSITORY
  const serverUrl = env.SERVER_URL || 'https://github.com'
  const pr = event.pull_request
  const pullRequest = {
    number: pr.number,
    title: pr.title,
    body: pr.body ?? '',
    headRef: pr.head.ref,
    headSha: pr.head.sha,
    baseRef: pr.base.ref,
    baseSha: pr.base.sha,
  }
  validateReleaseMetadata(pullRequest)
  const compare = fetchCompare(
    api,
    `repos/${repository}/compare/${pullRequest.baseSha}...${pullRequest.headSha}`,
  )
  const { included, unassociated } = listIncludedPullRequests(api, repository, compare)
  if (unassociated.length > 0) {
    log(
      `::notice::The release contains ${unassociated.length} commit(s) without an associated pull request; they are recorded in the manifest without PRD associations.`,
    )
  }
  const sorted = included.sort((a, b) => a.number - b.number)
  if (sorted.length === 0) {
    throw new ManifestError(
      'No merged pull requests could be associated with the release commits.',
    )
  }
  const classification = classifyPullRequests(sorted, { serverUrl, repository })
  if (classification.milestones.size > MAX_PRDS) {
    throw new ManifestError(
      `Release declares ${classification.milestones.size} PRDs; the safe limit is ${MAX_PRDS}.`,
    )
  }
  const milestones = {}
  const prdMarkdownByPath = {}
  for (const number of classification.milestones.keys()) {
    milestones[number] = api(`repos/${repository}/milestones/${number}`)
    const prdPath = resolvePrdPath(milestones[number].description, repository)
    if (!(prdPath in prdMarkdownByPath)) {
      try {
        prdMarkdownByPath[prdPath] = readPrd(prdPath, pullRequest.headSha)
      } catch {
        throw new ManifestError(
          `PRD ${prdPath} of milestone ${number} could not be read at the release head.`,
        )
      }
    }
  }
  const manifest = buildManifest({
    repository,
    serverUrl,
    pullRequest,
    includedPullRequests: sorted,
    unassociatedCommits: unassociated,
    milestones,
    prdMarkdownByPath,
  })
  log(`Prepared ${manifest.milestones.length} affected milestone(s).`)
  return manifest
}

export function buildGithubOutputs(manifest) {
  const matrix = manifest.milestones.map(
    ({ number, title, url, prd_path, prd_url, affected_requirements }) => ({
      number,
      title,
      url,
      prd_path,
      prd_url,
      affected_requirements,
    }),
  )
  return {
    'has-prds': String(matrix.length > 0),
    milestones: JSON.stringify(matrix),
    version: manifest.version,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const outputIndex = process.argv.indexOf('--output')
    const outputPath =
      outputIndex === -1 ? 'manifest.json' : process.argv[outputIndex + 1]
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
    const manifest = prepareManifest({ event })
    writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`)
    if (process.env.GITHUB_OUTPUT) {
      const lines = Object.entries(buildGithubOutputs(manifest)).map(
        ([key, value]) => `${key}=${value}`,
      )
      appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
    }
  } catch (error) {
    // Messages of ManifestError are built from release metadata only.
    console.error(
      error instanceof ManifestError
        ? error.message
        : `Release E2E manifest failed (${error?.name ?? 'Error'}). Check GitHub access; no private details are logged.`,
    )
    process.exitCode = 1
  }
}
