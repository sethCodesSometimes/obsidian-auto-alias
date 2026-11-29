/**
 * Candidate alias generation.
 *
 * Phase 1 (always): pluralize the note's basename.
 * Phase 2 (optional): ask an LLM for additional forms (quantify, quantified,
 * etc.) that are NOT the base word and NOT its plural.
 */

import { pluralize } from "./pluralize";
import { fetchAliasesFromOpenAI } from "./llm";
import { AutoAliasSettings } from "./types";

export interface CandidateResult {
  aliases: string[];
  skipped: string[];
  source: "plural" | "llm";
}

export async function generateCandidates(
  base: string,
  noteBody: string,
  settings: AutoAliasSettings
): Promise<CandidateResult> {
  const aliases: string[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();

  const plural = pluralize(base);
  if (plural !== base && !seen.has(plural.toLowerCase())) {
    seen.add(plural.toLowerCase());
    aliases.push(plural);
  }

  if (settings.useLLM) {
    const raw = await fetchAliasesFromOpenAI(
      base,
      settings.apiBaseUrl,
      settings.apiKey,
      settings.model,
      settings.maxTokens
    );
    for (const cand of raw) {
      const lower = cand.toLowerCase();
      if (lower === base.toLowerCase() || lower === plural.toLowerCase()) {
        skipped.push(cand);
        continue;
      }
      if (seen.has(lower)) {
        continue;
      }
      if (settings.requireInNote && !containsWord(noteBody, cand)) {
        skipped.push(cand);
        continue;
      }
      seen.add(lower);
      aliases.push(cand);
    }
  }

  return { aliases, skipped, source: settings.useLLM ? "llm" : "plural" };
}

/** True if `word` appears as a whole word in `body` (case-insensitive). */
function containsWord(body: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\w])${escaped}($|[^\\w])`, "im").test(body);
}