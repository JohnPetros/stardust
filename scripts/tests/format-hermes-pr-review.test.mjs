import assert from 'node:assert/strict'
import { test } from 'node:test'

import { formatFinding, formatReviewSummary } from '../format-hermes-pr-review.mjs'

const INPUT = {
  base_sha: 'a'.repeat(40),
  head_sha: 'b'.repeat(40),
  range_base_sha: 'a'.repeat(40),
  review_mode: 'full',
}
const FINDING = {
  path: 'apps/web/src/example.ts',
  line: 526,
  area: 'architecture',
  severity: 'P2',
  title: 'Funções auxiliares fora da classe',
  body: 'Mova as funções para a classe.',
}

function summarize({ findings = [], status = 'complete', input = INPUT, findingUrls }) {
  return formatReviewSummary({
    output: { review_status: status, summary: 'Revisão\nconcluída.' },
    findings,
    findingUrls,
    input,
  })
}

test('formats an inline comment with severity, area, title and body', () => {
  assert.equal(
    formatFinding(FINDING),
    '### 🟠 P2 · Arquitetura\n\n**Funções auxiliares fora da classe**\n\nMova as funções para a classe.',
  )
})

test('formats the summary with verdict, counts, linked findings and footer', () => {
  const url = 'https://github.com/example/pull/1#discussion_r1'
  assert.equal(
    summarize({ findings: [FINDING], findingUrls: [url] }),
    [
      '## 📋 Resumo da revisão',
      '**Veredito:** 🟠 Mudanças solicitadas, com 1 P2 a corrigir antes do merge.',
      'Revisão concluída.',
      '| 🔴 P1 | 🟠 P2 | 🟡 P3 |\n| :---: | :---: | :---: |\n| 0 | 1 | 0 |',
      '### Apontamentos',
      `| Severidade | Apontamento | Local |\n| :--- | :--- | :--- |\n| 🟠 P2 | [Funções auxiliares fora da classe](${url}) | \`src/example.ts:526\` |`,
      '<sub>Commit revisado `bbbbbbb`, revisão completa. Critério: `documentation/rules/pr-review-rules.md` do commit base `aaaaaaa`.</sub>',
    ].join('\n\n'),
  )
})

test('describes the verdict by the highest severity and the review status', () => {
  const finding = (severity) => ({ ...FINDING, severity })
  for (const [options, verdict] of [
    [
      { findings: [finding('P2'), finding('P1')] },
      '🔴 Mudanças solicitadas, com 1 P1 e 1 P2',
    ],
    [{ findings: [finding('P3')] }, '🟡 Sem bloqueios, apenas 1 apontamento P3.'],
    [
      { findings: [finding('P3'), finding('P3')] },
      '🟡 Sem bloqueios, apenas 2 apontamentos P3.',
    ],
    [{}, '🟢 Nenhum apontamento.'],
    [{ input: { ...INPUT, review_mode: 'incremental' } }, '🟢 Nenhum apontamento novo.'],
    [{ status: 'partial' }, '⚪ Nenhum apontamento. A revisão foi parcial.'],
    [{ status: 'blocked' }, '⚪ Revisão bloqueada: nenhuma área foi revisada.'],
  ]) {
    assert.ok(summarize(options).includes(`**Veredito:** ${verdict}`), verdict)
  }
})

test('omits the tables that have nothing to show and flags incomplete reviews', () => {
  assert.ok(!summarize({}).includes('### Apontamentos'))
  assert.ok(!summarize({}).includes('não foi concluída'))
  const blocked = summarize({ status: 'blocked' })
  assert.ok(!blocked.includes('🔴 P1'))
  assert.match(blocked, /não foi concluída integralmente/)
})

test('keeps a model title inside its table cell', () => {
  const summary = summarize({
    findings: [{ ...FINDING, title: 'Use a | b\nem [x]' }],
  })
  assert.ok(summary.includes('| Use a \\| b em \\[x\\] |'))
})
