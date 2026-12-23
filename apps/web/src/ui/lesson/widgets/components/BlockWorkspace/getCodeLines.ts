export type CodeTokenKind = 'keyword' | 'call' | 'number' | 'string' | 'plain'

export type CodeToken = {
  text: string
  kind: CodeTokenKind
}

// The words and literals of the Delégua the blocks write; the rest stays plain.
const TOKEN =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(var|se|senão|senao|enquanto|para|verdadeiro|falso|e|ou|não|nao)(?![\p{L}\d_])|\b(escreva|leia|tamanho|arredondar)(?=\()|(?<![\p{L}\d_])(\d+(?:\.\d+)?)/gu

const KINDS: CodeTokenKind[] = ['string', 'keyword', 'call', 'number']

function getLineTokens(line: string) {
  const tokens: CodeToken[] = []
  let end = 0

  for (const match of line.matchAll(TOKEN)) {
    if (match.index > end) {
      tokens.push({ text: line.slice(end, match.index), kind: 'plain' })
    }

    const group = match.slice(1).findIndex((value) => value !== undefined)
    tokens.push({ text: match[0], kind: KINDS[group] })
    end = match.index + match[0].length
  }

  if (end < line.length) tokens.push({ text: line.slice(end), kind: 'plain' })

  return tokens
}

/** The lines of a generated program, ready to be listed with their colours. */
export function getCodeLines(code: string) {
  return code.trimEnd().split('\n').map(getLineTokens)
}
