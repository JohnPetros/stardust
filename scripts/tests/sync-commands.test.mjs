import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { assertScriptSyntax, runScript } from './helpers.mjs'

test('command synchronizer has valid syntax', () =>
  assertScriptSyntax('sync-commands.mjs'))

const LINKING_PROMPT = `---
description: links to its support files
---

Read [\`create-x/guide.md\`](create-x/guide.md#part) and [the other one](other-prompt.md).
Keep [the web](https://example.com), [a section](#part) and [a placeholder](URL).
Write links like \`[guide](create-x/guide.md)\` in the output.

\`\`\`md
[template](create-x/guide.md)
\`\`\`
`

async function generateCommands() {
  const root = await mkdtemp(path.join(tmpdir(), 'stardust-sync-commands-'))
  const files = {
    'documentation/prompts/create-x-prompt.md': LINKING_PROMPT,
    'documentation/prompts/create-x/guide.md': '# Guide\n',
    'documentation/prompts/other-prompt.md': '---\ndescription: no links\n---\n',
    'documentation/agents/a-agent.md':
      '---\nname: a-agent\ndescription: fixture\n---\n\n[rules](../rules.md)\n',
    'documentation/rules.md': '# Rules\n',
  }
  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true })
    await writeFile(path.join(root, file), content)
  }
  await runScript('sync-commands.mjs', [], { cwd: root })
  return root
}

function assertLinksTo(root, file, content, label, target) {
  const link = content.match(new RegExp(`\\[${label}\\]\\(([^)#]+)`))?.[1]
  const resolved = path.resolve(root, path.dirname(file), link ?? 'missing')
  assert.equal(resolved, path.join(root, target), `${file}: ${link}`)
  assert.ok(existsSync(resolved))
}

test('generated skills and commands reach the files their prompt links to', async () => {
  const root = await generateCommands()
  try {
    for (const file of [
      '.agents/skills/create-x/SKILL.md',
      '.claude/commands/create-x.md',
      '.cursor/commands/create-x.md',
      '.opencode/commands/create-x.md',
    ]) {
      const content = await readFile(path.join(root, file), 'utf8')
      const guide = 'documentation/prompts/create-x/guide.md'
      const other = 'documentation/prompts/other-prompt.md'
      assertLinksTo(root, file, content, '`create-x/guide.md`', guide)
      assertLinksTo(root, file, content, 'the other one', other)
      assert.match(content, /guide\.md#part\)/)
      assert.match(content, /\(https:\/\/example\.com\)/)
      assert.match(content, /\[a section\]\(#part\)/)
      assert.match(content, /\[a placeholder\]\(URL\)/)
      // Examples of what to write are not links of this file.
      assert.match(content, /`\[guide\]\(create-x\/guide\.md\)`/)
      assert.match(content, /^\[template\]\(create-x\/guide\.md\)$/m)
      assert.ok(content.startsWith('---\n'), `${file} keeps its frontmatter first`)
    }

    const skill = '.agents/skills/a-agent/SKILL.md'
    const content = await readFile(path.join(root, skill), 'utf8')
    assertLinksTo(root, skill, content, 'rules', 'documentation/rules.md')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('leaves the sources untouched and still links prompts that need no change', async () => {
  const root = await generateCommands()
  try {
    // A second run must not write through the links of the first one.
    await runScript('sync-commands.mjs', [], { cwd: root })

    const source = path.join(root, 'documentation/prompts/create-x-prompt.md')
    assert.equal(await readFile(source, 'utf8'), LINKING_PROMPT)
    const other = await lstat(path.join(root, '.claude/commands/other.md'))
    assert.ok(other.isSymbolicLink())
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
