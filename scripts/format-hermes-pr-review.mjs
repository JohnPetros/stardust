const AREA_LABELS = {
  security: 'Segurança',
  requirements: 'Requisitos',
  architecture: 'Arquitetura',
  regression: 'Regressão',
  performance: 'Desempenho',
}
const SEVERITY_ICONS = { P1: '🔴', P2: '🟠', P3: '🟡' }
const REVIEW_POLICY_PATH = 'documentation/rules/pr-review-rules.md'

export const REVIEW_AREAS = Object.keys(AREA_LABELS)
export const SEVERITIES = Object.keys(SEVERITY_ICONS)

function toSingleLine(text) {
  return text.replace(/\s+/g, ' ').trim()
}

function escapeTableText(text) {
  return toSingleLine(text).replace(/[\\[\]|]/g, '\\$&')
}

function toShortSha(sha) {
  return sha.slice(0, 7)
}

function toShortLocation({ path, line }) {
  return `${path.split('/').slice(-2).join('/')}:${line}`
}

function countBySeverity(findings, severity) {
  return findings.filter((finding) => finding.severity === severity).length
}

export function formatFinding({ severity, area, title, body }) {
  return [
    `### ${SEVERITY_ICONS[severity]} ${severity} · ${AREA_LABELS[area]}`,
    `**${toSingleLine(title)}**`,
    body,
  ].join('\n\n')
}

function describeVerdict(findings, reviewStatus, reviewMode) {
  if (reviewStatus === 'blocked') {
    return '⚪ Revisão bloqueada: nenhuma área foi revisada.'
  }
  const isPartial = reviewStatus === 'partial'
  const partialNote = isPartial ? ' A revisão foi parcial.' : ''
  const blockers = ['P1', 'P2']
    .map((severity) => ({ severity, count: countBySeverity(findings, severity) }))
    .filter(({ count }) => count > 0)
  if (blockers.length) {
    const icon = SEVERITY_ICONS[blockers[0].severity]
    const description = blockers
      .map(({ severity, count }) => `${count} ${severity}`)
      .join(' e ')
    return `${icon} Mudanças solicitadas, com ${description} a corrigir antes do merge.${partialNote}`
  }
  if (findings.length) {
    const noun = findings.length === 1 ? 'apontamento' : 'apontamentos'
    return `🟡 Sem bloqueios, apenas ${findings.length} ${noun} P3.${partialNote}`
  }
  const empty =
    reviewMode === 'incremental' ? 'Nenhum apontamento novo.' : 'Nenhum apontamento.'
  return `${isPartial ? '⚪' : '🟢'} ${empty}${partialNote}`
}

function formatSeverityTable(findings) {
  const row = (cells) => `| ${cells.join(' | ')} |`
  return [
    row(SEVERITIES.map((severity) => `${SEVERITY_ICONS[severity]} ${severity}`)),
    row(SEVERITIES.map(() => ':---:')),
    row(SEVERITIES.map((severity) => countBySeverity(findings, severity))),
  ].join('\n')
}

function formatFindingRow(finding, url) {
  const title = escapeTableText(finding.title)
  const link = url ? `[${title}](${url})` : title
  return `| ${SEVERITY_ICONS[finding.severity]} ${finding.severity} | ${link} | \`${toShortLocation(finding)}\` |`
}

function formatFindingsTable(findings, findingUrls) {
  if (!findings.length) return []
  return [
    '### Apontamentos',
    [
      '| Severidade | Apontamento | Local |',
      '| :--- | :--- | :--- |',
      ...findings.map((finding, index) => formatFindingRow(finding, findingUrls[index])),
    ].join('\n'),
  ]
}

function formatFooter(input) {
  const mode =
    input.review_mode === 'incremental'
      ? `revisão incremental desde \`${toShortSha(input.range_base_sha)}\``
      : 'revisão completa'
  return `<sub>Commit revisado \`${toShortSha(input.head_sha)}\`, ${mode}. Critério: \`${REVIEW_POLICY_PATH}\` do commit base \`${toShortSha(input.base_sha)}\`.</sub>`
}

// `findingUrls` follows the order of `findings`; a missing URL leaves the title unlinked.
export function formatReviewSummary({ output, findings, findingUrls = [], input }) {
  const status = output.review_status
  return [
    '## 📋 Resumo da revisão',
    `**Veredito:** ${describeVerdict(findings, status, input.review_mode)}`,
    toSingleLine(output.summary),
    ...(status === 'blocked' ? [] : [formatSeverityTable(findings)]),
    ...formatFindingsTable(findings, findingUrls),
    ...(status === 'complete'
      ? []
      : [
          '**A revisão não foi concluída integralmente. Execute novamente após resolver o bloqueio.**',
        ]),
    formatFooter(input),
  ].join('\n\n')
}
