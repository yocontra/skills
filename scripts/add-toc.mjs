#!/usr/bin/env node
// add-toc.mjs — put a "## Contents" list at the top of long reference files.
//
// An agent may preview a reference with a partial read, so a file over 100
// lines needs its sections listed at the top. The list is generated from the
// `## ` headings, plus `### ` when a file has few of those. It is plain text,
// not anchor links. Running it again refreshes an existing list.
//
// Usage: node scripts/add-toc.mjs <file.md>...

import { readFileSync, writeFileSync } from 'node:fs'

// Threshold from Anthropic's skill authoring best practices.
const MIN_LINES = 100
// Below this many `## ` sections the list says too little, so `### ` joins it.
const MIN_SECTIONS = 4

const files = process.argv.slice(2)
if (!files.length) {
  console.error('usage: add-toc.mjs <file.md>...')
  process.exit(2)
}

const H2 = /^(##) (.+)$/
const H2_H3 = /^(###?) (.+)$/

/** Lines outside code fences that match, as { line, mark, text }. */
function headings(lines, pattern) {
  const found = []
  let fence = null
  lines.forEach((text, line) => {
    const mark = text.match(/^\s*(`{3,}|~{3,})(.*)$/)
    if (mark) {
      if (!fence) fence = mark[1]
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = null
    } else if (!fence) {
      const m = text.match(pattern)
      if (m) found.push({ line, mark: m[1], text: m[2].trim() })
    }
  })
  return found
}

for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n')
  const old = headings(lines, H2).find((h) => h.text === 'Contents')
  if (old) {
    let end = old.line + 1
    while (end < lines.length && /^( *- .*|\s*)$/.test(lines[end])) end++
    lines.splice(old.line, end - old.line)
  }
  if (lines.length <= MIN_LINES) {
    if (old) writeFileSync(file, lines.join('\n'))
    continue
  }
  let sections = headings(lines, H2)
  if (sections.length < MIN_SECTIONS) sections = headings(lines, H2_H3)
  if (sections.length < 2) {
    console.error(`add-toc: ${file}: fewer than two sections, no list added; split the file into "## " sections first`)
    continue
  }
  const nested = sections.some((s) => s.mark === '##')
  const list = sections.map((s) => `${nested && s.mark === '###' ? '  ' : ''}- ${s.text}`)
  // Above the first section, and above any template block or rule before it.
  const block = lines.findIndex((l, i) => i > 0 && /^(`{3,}|~{3,}|---$)/.test(l))
  const at = block > 0 ? Math.min(block, sections[0].line) : sections[0].line
  lines.splice(at, 0, '## Contents', '', ...list, '')
  writeFileSync(file, lines.join('\n'))
  console.log(`${file}: ${sections.length} sections`)
}
