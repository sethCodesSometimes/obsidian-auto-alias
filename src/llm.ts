/**
 * Minimal OpenAI-compatible API client: returns candidate alias lines for a
 * single word (or phrase) by sending the word in a prompt that asks for
 * exact strings and forbids the base word itself.
 */

const SYSTEM_PROMPT =
  "You suggest alias names for note titles. For the given word or phrase, " +
  "list ONLY alias strings, one per line, plain text, no numbering, no " +
  "quotes, no extra explanation. NEVER include the input word/phrase " +
  "itself, its exact plural, or its exact singular form. Prefer concise, " +
  "natural, useful aliases a reader might search for.";

export async function fetchAliasesFromOpenAI(
  base: string,
  apiBaseUrl: string,
  apiKey: string,
  model: string,
  maxTokens: number
): Promise<string[]> {
  const endpoint = apiBaseUrl.replace(/\/+$/, "") + "/chat/completions";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Word/phrase: ${base}` },
      ],
      max_tokens: maxTokens,
      temperature: 0.2,
      stream: false,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM responded ${res.status}: ${errText}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.replace(/^[-•*\d.)\s]+/, "").trim())
    .filter((line) => line.length > 0);
}