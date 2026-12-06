import { existsSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

// Code blocks and code spans come first so the links written inside them are skipped.
const CODE_OR_LINK_TARGET =
  /^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[^\n]*$|`[^`\n]*`|\]\(([^)\s]+)/gm

// A scheme, an anchor of the same file or a path from the root.
const NOT_RELATIVE = /^([a-z][a-z0-9+.-]*:|#|\/)/i

/**
 * A copy generated from a Markdown file lives in another folder, so its relative links must
 * be rebuilt from there. Targets that do not exist, such as placeholders, are left as written.
 */
export function rewriteRelativeLinks(content, sourceFile, destinationFile) {
  return content.replace(CODE_OR_LINK_TARGET, (match, _fence, link) => {
    if (!link || NOT_RELATIVE.test(link)) return match

    const [path, ...anchor] = link.split('#')
    const target = resolve(dirname(sourceFile), path)
    if (!existsSync(target)) return match

    const rebuilt = relative(dirname(destinationFile), target).replaceAll('\\', '/')
    return `](${[rebuilt, ...anchor].join('#')}`
  })
}
