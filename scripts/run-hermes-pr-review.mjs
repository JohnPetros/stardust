import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { matchesGlob, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  formatFinding,
  formatReviewSummary,
  REVIEW_AREAS,
  SEVERITIES,
} from './format-hermes-pr-review.mjs'

const CI_WORKFLOWS = [
  'core-package-ci.yaml',
  'server-app-ci.yaml',
  'web-app-ci.yaml',
  'backoffice-app-ci.yaml',
  'backoffice-cli-ci.yaml',
]
const BOT_LOGIN = 'github-actions[bot]'
// The `crew-code-review` marker is kept so reviews published before the move to Hermes
// still count for incremental reviews.
const REVIEW_MARKER = /^<!-- crew-code-review:([0-9a-f]{40}):complete -->/
const HERMES_AGENT = 'pr-reviewer'
const RUN_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/
const sleep = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds))

class HermesReviewError extends Error {}

function git(...args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function github(path, body, method = 'POST') {
  const args = ['api', path]
  if (body) args.push('--method', method, '--input', '-')
  return JSON.parse(
    execFileSync('gh', args, {
      input: body ? JSON.stringify(body) : undefined,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    }),
  )
}

async function listPages(api, path, key) {
  const items = []
  for (let page = 1; ; page += 1) {
    const response = await api(
      `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`,
    )
    const batch = key ? response[key] : response
    items.push(...batch)
    if (batch.length < 100) return items
  }
}

// CI currently uses quoted block lists. Fail closed if this subset changes,
// rather than silently skipping a newly applicable check. Read the PR's YAML as data.
export function selectApplicableWorkflows(readWorkflow, changedFiles) {
  return CI_WORKFLOWS.filter((file) => {
    const source = readWorkflow(`.github/workflows/${file}`)
    if (!source) return false // Workflow deleted by this PR.
    if (!/^ {2}pull_request:\s*$/m.test(source) || /^ {4}paths-ignore:/m.test(source)) {
      throw new HermesReviewError(`Unsupported CI trigger in ${file}`)
    }
    const lines = source.split('\n')
    const start = lines.findIndex((line) => /^ {4}paths:/.test(line))
    if (start === -1) return true
    if (lines[start].trim() !== 'paths:')
      throw new HermesReviewError(`Unsupported CI paths in ${file}`)
    const patterns = []
    for (const line of lines.slice(start + 1)) {
      if (!line.trim() || line.trim().startsWith('#')) continue
      if (!/^ {6}/.test(line)) break
      const match = /^ {6}- ['"]([^'"\\]+)['"]\s*$/.exec(line)
      if (!match) throw new HermesReviewError(`Unsupported CI path in ${file}`)
      patterns.push(match[1])
    }
    if (!patterns.length) throw new HermesReviewError(`Empty CI paths in ${file}`)
    return changedFiles.some((path) => {
      let isIncluded = false
      for (const pattern of patterns) {
        const isExcluded = pattern.startsWith('!')
        if (matchesGlob(path, isExcluded ? pattern.slice(1) : pattern)) {
          isIncluded = !isExcluded
        }
      }
      return isIncluded
    })
  })
}

// Most recent first. Only complete reviews published by the Actions bot on the
// commit named in their own marker can seed an incremental range.
export function listReviewedShas(reviews, headSha) {
  return reviews
    .filter((review) => review.user?.login === BOT_LOGIN && review.state === 'COMMENTED')
    .map((review) => {
      const sha = REVIEW_MARKER.exec(review.body ?? '')?.[1]
      return sha && sha === review.commit_id && sha !== headSha ? sha : null
    })
    .filter(Boolean)
    .reverse()
}

function isReviewableAncestor(runGit, sha, headSha) {
  try {
    runGit('cat-file', '-e', `${sha}^{commit}`)
    runGit('merge-base', '--is-ancestor', sha, headSha)
    return true
  } catch {
    return false // Unknown commit or force-pushed away: fall back to the next one.
  }
}

function listChangedLines(runGit, diffArgs, range, paths) {
  const changedLines = []
  for (const path of paths) {
    const patch = runGit(...diffArgs, '--unified=0', range, '--', path)
    let lineNumber = null
    for (const line of patch.split('\n')) {
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line)
      if (hunk) lineNumber = Number(hunk[1])
      else if (lineNumber !== null && line.startsWith('+')) {
        changedLines.push({ path, line: lineNumber++ })
      } else if (lineNumber !== null && line.startsWith(' ')) lineNumber += 1
    }
  }
  return changedLines
}

// Keeps only the hunks that add at least one line the review may comment on, so the
// text sent to Hermes does not carry what a merge from main brought into the same file.
export function filterDiffHunks(diff, changedLines) {
  const allowed = new Set(changedLines.map(({ path, line }) => `${path}:${line}`))
  return diff
    .split(/^(?=diff --git )/m)
    .map((section) => {
      if (!section.startsWith('diff --git ')) return section
      const lines = section.replace(/\n$/, '').split('\n')
      const firstHunk = lines.findIndex((line) => line.startsWith('@@ '))
      if (firstHunk === -1) return ''
      const header = lines.slice(0, firstHunk)
      const target = header.find((line) => line.startsWith('+++ '))?.slice(4)
      if (target === '/dev/null') return section // Deleted file belonging to the PR.
      const path = target?.replace(/^b\//, '')
      const hunks = []
      for (const line of lines.slice(firstHunk)) {
        if (line.startsWith('@@ ')) hunks.push([line])
        else hunks.at(-1).push(line)
      }
      const kept = hunks.filter((hunk) => {
        let lineNumber = Number(/^@@ -\d+(?:,\d+)? \+(\d+)/.exec(hunk[0])?.[1])
        return hunk.slice(1).some((line) => {
          if (line.startsWith('+')) return allowed.has(`${path}:${lineNumber++}`)
          if (line.startsWith(' ')) lineNumber += 1
          return false
        })
      })
      return kept.length ? `${[...header, ...kept.flat()].join('\n')}\n` : ''
    })
    .join('')
}

export function buildReviewInput(pr, runGit = git, { reviewedShas = [] } = {}) {
  const base = pr.base.sha
  const head = pr.head.sha
  if (![base, head].every((sha) => /^[0-9a-f]{40}$/.test(sha))) {
    throw new HermesReviewError('Invalid PR commit SHA')
  }
  runGit('fetch', '--no-tags', 'origin', `refs/pull/${pr.number}/head`)
  if (runGit('rev-parse', 'FETCH_HEAD').trim() !== head) {
    throw new HermesReviewError('PR head changed while fetching')
  }
  const rangeBase = runGit('merge-base', base, head).trim()
  const prRange = `${rangeBase}..${head}`
  const diffArgs = ['diff', '--no-ext-diff', '--no-textconv', '--find-renames']
  const listPaths = (range, ...extra) =>
    runGit(...diffArgs, '--name-only', ...extra, '-z', range)
      .split('\0')
      .filter(Boolean)
  const prFiles = listPaths(prRange)

  // Incremental reviews cover only what changed since the last complete review, and
  // never anything a merge from main brought in: that is not part of the PR itself.
  const reviewedSha = reviewedShas.find((sha) => isReviewableAncestor(runGit, sha, head))
  const range = reviewedSha ? `${reviewedSha}..${head}` : prRange
  const inPr = new Set(prFiles)
  const changedFiles = reviewedSha ? listPaths(range).filter((p) => inPr.has(p)) : prFiles
  const deletedFiles = (
    reviewedSha
      ? listPaths(range, '--diff-filter=D')
      : listPaths(prRange, '--diff-filter=D')
  ).filter((path) => !reviewedSha || inPr.has(path))
  let changedLines = listChangedLines(runGit, diffArgs, range, changedFiles)
  if (reviewedSha) {
    const prLines = new Set(
      listChangedLines(runGit, diffArgs, prRange, changedFiles).map(
        ({ path, line }) => `${path}:${line}`,
      ),
    )
    changedLines = changedLines.filter(({ path, line }) => prLines.has(`${path}:${line}`))
  }
  // The whole diff is sent, with no size limit: a truncated diff forces a partial review.
  let diff = runGit(
    ...diffArgs,
    '--unified=40',
    range,
    ...(reviewedSha && changedFiles.length ? ['--', ...changedFiles] : []),
  )
  if (reviewedSha) diff = filterDiffHunks(diff, changedLines)
  return {
    repository: 'JohnPetros/stardust',
    pull_number: pr.number,
    base_sha: base,
    head_sha: head,
    range_base_sha: reviewedSha ?? rangeBase,
    review_mode: reviewedSha ? 'incremental' : 'full',
    agents_md: runGit('show', `${base}:AGENTS.md`),
    review_md: runGit('show', `${base}:documentation/rules/pr-review-rules.md`),
    changed_files: changedFiles,
    changed_lines: changedLines,
    diff,
    regression_facts: {
      deleted_files: deletedFiles,
      changed_migrations: changedFiles.filter((path) =>
        /(?:^|\/)migrations\//.test(path),
      ),
    },
  }
}

// Safe, non-private description of an unexpected failure. It never includes the error
// message, subprocess output, request bodies or tokens: only the error class, a
// well-formed error code and, for gh/git subprocess failures, the command, exit status,
// HTTP status and the repository API endpoint.
export function describeUnexpectedError(error) {
  const parts = [typeof error?.name === 'string' ? error.name : 'Error']
  const code = error?.code ?? error?.cause?.code
  if (typeof code === 'string' && /^[A-Z][A-Z0-9_]*$/.test(code)) {
    parts.push(`code=${code}`)
  }
  const command = error?.path
  if ((command === 'gh' || command === 'git') && Number.isInteger(error.status)) {
    parts.push(`${command} exit=${error.status}`)
    const args = Array.isArray(error.spawnargs) ? error.spawnargs : []
    const endpoint = command === 'gh' ? args[args.indexOf('api') + 1] : undefined
    if (/^repos\/[\w.-]+\/[\w.-]+\/[\w/.?=&-]+$/.test(endpoint ?? '')) {
      parts.push(`endpoint=${endpoint}`)
    }
    const http = String(error.stderr ?? '').match(/\(HTTP (\d{3})\)/)
    if (http) parts.push(`http=${http[1]}`)
  }
  return parts.join(' ')
}

// The run comes from the Hermes API: only well-formed identifiers are printed, never the
// error message or any other field.
function describeRunFailure(run) {
  const isIdentifier = (value) =>
    typeof value === 'string' && /^[a-z_]{1,64}$/.test(value)
  const status = isIdentifier(run.status) ? run.status : 'invalid'
  const code = run.error?.code
  return isIdentifier(code) ? `status=${status} code=${code}` : `status=${status}`
}

// Hermes returns the agent's final answer as text. The agent is told to answer with the
// JSON object alone; a single surrounding Markdown fence is tolerated, anything else is
// rejected without echoing the text.
export function parseReviewOutput(text) {
  if (typeof text !== 'string')
    throw new HermesReviewError('Hermes returned no review output')
  const fenced = text.trim().match(/^```(?:json)?\s*\n([\s\S]*)\n```$/)
  try {
    return JSON.parse(fenced ? fenced[1] : text)
  } catch {
    throw new HermesReviewError('Invalid Hermes review output: not JSON')
  }
}

export function validateReview(output, input) {
  const isText = (text) => typeof text === 'string' && text.trim().length > 0
  if (
    output?.scope !== 'repository' ||
    output.head_sha !== input.head_sha ||
    !['complete', 'partial', 'blocked'].includes(output.review_status) ||
    !isText(output.summary) ||
    !Array.isArray(output.findings) ||
    output.findings.length > 20
  ) {
    throw new HermesReviewError('Invalid Hermes review output or mismatched head SHA')
  }
  const allowed = new Set(
    input.changed_lines.map(({ path, line }) => JSON.stringify([path, line])),
  )
  for (const finding of output.findings) {
    if (
      !SEVERITIES.includes(finding.severity) ||
      !REVIEW_AREAS.includes(finding.area) ||
      !isText(finding.path) ||
      !Number.isSafeInteger(finding.line) ||
      finding.line <= 0 ||
      !isText(finding.title) ||
      !isText(finding.body) ||
      !input.changed_files.includes(finding.path) ||
      !allowed.has(JSON.stringify([finding.path, finding.line]))
    ) {
      throw new HermesReviewError(
        'Invalid Hermes finding or location outside added PR lines',
      )
    }
  }
  return output
}

function buildReviewBody(output, findings, findingUrls, input) {
  const marker = `<!-- crew-code-review:${output.head_sha}:${output.review_status} -->`
  const summary = formatReviewSummary({ output, findings, findingUrls, input })
  return `${marker}\n${summary}`
}

function isSameComment(first, second) {
  return (
    first.path === second.path && first.line === second.line && first.body === second.body
  )
}

// One entry per distinct finding, with the inline comment that carries it.
function listInlineFindings(findings) {
  const inlineFindings = []
  for (const finding of findings) {
    const { path, line } = finding
    const comment = { path, line, side: 'RIGHT', body: formatFinding(finding) }
    if (!inlineFindings.some((known) => isSameComment(known.comment, comment))) {
      inlineFindings.push({ finding, comment })
    }
  }
  return inlineFindings
}

// Shows on the PR that Hermes picked it up. GitHub keeps one reaction per user, so later
// runs do not add another one, and a failure here never stops the review.
async function addStartReaction({ api, number, log }) {
  try {
    await api(`repos/JohnPetros/stardust/issues/${number}/reactions`, {
      content: 'eyes',
    })
  } catch (error) {
    log(
      `::warning title=Hermes PR review::The PR has no start reaction (${describeUnexpectedError(error)}).`,
    )
  }
}

async function publishReview({ api, root, output, input, log }) {
  const inlineFindings = listInlineFindings(output.findings)
  const findings = inlineFindings.map(({ finding }) => finding)
  const buildBody = (published) =>
    buildReviewBody(
      output,
      findings,
      inlineFindings.map(
        ({ comment }) =>
          published.find((candidate) => isSameComment(candidate, comment))?.html_url,
      ),
      input,
    )
  const existingComments = await listPages(api, `${root}/comments`)
  const comments = inlineFindings
    .map(({ comment }) => comment)
    .filter((comment) => !existingComments.some((known) => isSameComment(known, comment)))
  const review = await api(`${root}/reviews`, {
    commit_id: input.head_sha,
    event: 'COMMENT',
    body: buildBody(existingComments),
    ...(comments.length > 0 && { comments }),
  })
  // Comment URLs only exist after publication, so the summary is linked afterwards.
  if (comments.length > 0) {
    try {
      const body = buildBody(await listPages(api, `${root}/comments`))
      await api(`${root}/reviews/${review.id}`, { body }, 'PUT')
    } catch (error) {
      log(
        `::warning title=Hermes PR review::The summary has no finding links (${describeUnexpectedError(error)}).`,
      )
    }
  }
  return comments.length
}

export async function runHermesReview({
  event,
  env = process.env,
  api = github,
  runGit = git,
  request = fetch,
  pause = sleep,
  log = console.log,
  ciAttempts = 270,
  reviewAttempts = 150,
}) {
  const pr = event.pull_request
  if (
    event.repository?.full_name !== 'JohnPetros/stardust' ||
    !pr ||
    pr.draft ||
    pr.head.repo?.full_name !== 'JohnPetros/stardust' ||
    pr.base.ref !== 'main'
  ) {
    log('Hermes review skipped: PR is draft, external, or outside main.')
    return
  }
  const root = `repos/JohnPetros/stardust/pulls/${pr.number}`
  const marker = `<!-- crew-code-review:${pr.head.sha}:complete -->`
  const reviews = await listPages(api, `${root}/reviews`)
  if (
    reviews.some(
      (review) =>
        review.user?.login === BOT_LOGIN &&
        review.state === 'COMMENTED' &&
        review.commit_id === pr.head.sha &&
        review.body?.startsWith(marker),
    )
  ) {
    log('This commit already has a complete Hermes review.')
    return
  }
  if (!env.HERMES_API_URL || !env.HERMES_API_KEY) {
    throw new HermesReviewError(
      'Configure GitHub secrets HERMES_API_URL and HERMES_API_KEY',
    )
  }
  const hermesUrl = new URL(env.HERMES_API_URL)
  if (
    hermesUrl.protocol !== 'https:' ||
    hermesUrl.username ||
    hermesUrl.password ||
    hermesUrl.search ||
    hermesUrl.hash
  ) {
    throw new HermesReviewError(
      'HERMES_API_URL must be an HTTPS base URL without credentials, query or fragment',
    )
  }
  const input = buildReviewInput(pr, runGit, {
    reviewedShas: listReviewedShas(reviews, pr.head.sha),
  })
  // An incremental range that only deletes lines leaves no hunk to comment on, and Hermes
  // rejects an empty diff.
  if (!input.changed_files.length || !input.diff.trim()) {
    log('No changes to review.')
    return
  }
  const changedPaths = runGit(
    'diff',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--name-only',
    '-z',
    // GitHub evaluates CI path filters against the whole PR, not the incremental range.
    `${runGit('merge-base', pr.base.sha, input.head_sha).trim()}..${input.head_sha}`,
  )
    .split('\0')
    .filter(Boolean)
  const workflowFiles = new Set(
    runGit('ls-tree', '--name-only', `${input.head_sha}:.github/workflows`)
      .trim()
      .split('\n'),
  )
  const expected = selectApplicableWorkflows((file) => {
    if (!workflowFiles.has(file.slice('.github/workflows/'.length))) return null
    return runGit('show', `${input.head_sha}:${file}`)
  }, changedPaths)
  const assertCurrentHead = async () => {
    const current = await api(root)
    if (
      current.state !== 'open' ||
      current.draft ||
      current.head.sha !== pr.head.sha ||
      current.base.sha !== pr.base.sha
    )
      throw new HermesReviewError('PR changed or closed; refusing stale review')
  }
  let isReady = expected.length === 0
  for (let attempt = 0; !isReady && attempt < ciAttempts; attempt += 1) {
    const runs = await listPages(
      api,
      `repos/JohnPetros/stardust/actions/runs?head_sha=${pr.head.sha}&event=pull_request`,
      'workflow_runs',
    )
    isReady = expected.every((file) => {
      const candidates = runs.filter(
        (run) =>
          run.path === `.github/workflows/${file}` &&
          run.head_sha === pr.head.sha &&
          run.pull_requests?.some((pull) => pull.number === pr.number),
      )
      const latest = candidates.sort(
        (a, b) => b.id - a.id || b.run_attempt - a.run_attempt,
      )[0]
      if (latest?.status !== 'completed') return false
      if (latest.conclusion !== 'success')
        throw new HermesReviewError(`CI failed: ${file} (${latest.conclusion})`)
      return true
    })
    if (!isReady) {
      await assertCurrentHead()
      log('Waiting for applicable Stardust CI, before the review.')
      await pause(10_000)
    }
  }
  if (!isReady) throw new HermesReviewError('Timed out waiting for Stardust CI')
  await assertCurrentHead()

  // The `pr-reviewer` Hermes agent has no tools: everything it reviews travels in the
  // run input, built here from the trusted base and the diff.
  const runsUrl = `${hermesUrl.href.replace(/\/$/, '')}/p/${HERMES_AGENT}/v1/runs`
  async function hermesApi(url, body) {
    const response = await request(url, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: `Bearer ${env.HERMES_API_KEY}`,
        ...(body && {
          'Content-Type': 'application/json',
          'Idempotency-Key': `hermes:pr:${pr.number}:${pr.base.sha}:${pr.head.sha}:${env.GITHUB_RUN_ID}:${env.GITHUB_RUN_ATTEMPT}`,
        }),
      },
      ...(body && { body: JSON.stringify(body) }),
    })
    if (!response.ok)
      throw new HermesReviewError(`Hermes API failed with HTTP ${response.status}`)
    return response.json()
  }
  const created = await hermesApi(runsUrl, { input: JSON.stringify(input) })
  if (!RUN_ID_PATTERN.test(created.run_id)) {
    throw new HermesReviewError('Hermes returned an invalid run ID')
  }
  log(`Hermes review run created: ${created.run_id}`)
  await addStartReaction({ api, number: pr.number, log })
  let output
  for (let attempt = 0; attempt < reviewAttempts; attempt += 1) {
    const run = await hermesApi(`${runsUrl}/${created.run_id}`)
    if (run.run_id !== created.run_id)
      throw new HermesReviewError('Hermes returned a mismatched run ID')
    if (run.status === 'completed') {
      output = validateReview(parseReviewOutput(run.output), input)
      break
    }
    // `unknown` is not terminal: Hermes reports it while a restarted gateway recovers.
    if (!['started', 'queued', 'running', 'unknown'].includes(run.status)) {
      throw new HermesReviewError(
        `Hermes review failed or returned an unexpected status (${describeRunFailure(run)})`,
      )
    }
    await pause(10_000)
  }
  if (!output) throw new HermesReviewError('Hermes review timed out')
  await assertCurrentHead()
  const commentsCount = await publishReview({ api, root, output, input, log })
  log(
    `Hermes review published: ${output.review_status}, ${commentsCount} inline finding(s).`,
  )
  if (output.review_status !== 'complete')
    throw new HermesReviewError('Hermes review is incomplete; see PR review')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await runHermesReview({
      event: JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')),
    })
  } catch (error) {
    // Do not dump subprocess errors, HTTP responses or input containing private data.
    console.error(
      error instanceof HermesReviewError
        ? error.message
        : `Hermes review failed (${describeUnexpectedError(error)}). Check GitHub access and Hermes health; no private error details are logged.`,
    )
    process.exitCode = 1
  }
}
