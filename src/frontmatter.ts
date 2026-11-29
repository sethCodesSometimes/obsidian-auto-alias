/**
 * Frontmatter alias editing.
 *
 * We keep the file's YAML untouched wherever possible: a file whose
 * frontmatter has an `aliases` key already is edited only within that
 * block; otherwise aliases are injected just after the opening `---`
 * (the position Obsidian itself uses when adding properties).
 */

import { Editor } from "obsidian";

interface FrontmatterParse {
  offset: number; // char offset of the first `---`
  length: number; // total frontmatter block length, including trailing `---`
  content: string; // block content, excluding the `---` fences
}

/** Locates the frontmatter block at the start of the document. */
export function parseFrontmatter(doc: string): FrontmatterParse | null {
  const m = /^---\r?\n/.exec(doc);
  if (!m) {
    return null;
  }
  const start = m[0].length;
  const end = doc.indexOf("\n---", start);
  if (end === -1) {
    return null;
  }
  return { offset: 0, length: end + 4, content: doc.slice(start, end) };
}

/** Inserts/merges aliases and writes the result back through an Editor. */
export function setAliases(editor: Editor, newAliases: string[], keepExisting: boolean): number {
  const doc = editor.getValue();
  const fm = parseFrontmatter(doc) ?? { offset: 0, length: 0, content: "" };
  const existing = fm.content
    ? fm.content
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => /^-/.test(line))
        .map((line) => line.slice(1).trim())
        .map((s) => s.replace(/\\"/g, '"').replace(/\\\\/g, "\\"))
    : [];
  const merged = keepExisting ? [...new Set([...existing, ...newAliases])] : newAliases;
  if (merged.length === 0) {
    return -1;
  }

  let updated: string;
  let range: { from: number; to: number };
  if (fm.content) {
    updated = rewriteBlock(fm.content, merged);
    range = { from: fm.offset, to: fm.offset + fm.length };
  } else {
    updated = `---\naliases:\n${merged.map((a) => `  - "${a.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join("\n")}\n---\n\n`;
    range = { from: 0, to: 0 };
  }
  editor.replaceRange(updated, editor.offsetToPos(range.from), editor.offsetToPos(range.to));
  return merged.length;
}

/** Rewrites the `aliases:` key inside an existing block, or appends one. */
function rewriteBlock(content: string, aliases: string[]): string {
  const lines = content.split("\n");
  const list = aliases.map((a) => `  - "${a.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join("\n");
  let keyIdx = -1;
  let endIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^aliases\s*:\s*$/.test(lines[i])) {
      keyIdx = i;
      let j = i + 1;
      while (j < lines.length && /^[ \t]+[-.]/.test(lines[j])) {
        j++;
      }
      endIdx = j;
      break;
    }
  }
  if (keyIdx === -1) {
    lines.splice(0, 0, `aliases:\n${list}`);
    return lines.join("\n");
  }
  if (endIdx === -1) {
    lines.splice(keyIdx + 1, 0, list);
  } else {
    lines.splice(keyIdx + 1, endIdx - keyIdx - 1, list);
  }
  return lines.join("\n");
}