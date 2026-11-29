export interface AutoAliasSettings {
  /** Whether to use an LLM (OpenAI-compatible) to suggest additional alias forms. */
  useLLM: boolean;
  /** Base URL of the OpenAI-compatible API, e.g. http://127.0.0.1:11434/v1 or https://api.openai.com/v1 */
  apiBaseUrl: string;
  /** API key (optional for local endpoints like Ollama). */
  apiKey: string;
  /** Model name, e.g. gpt-4o-mini, qwen3.5:7b, llama3.1 */
  model: string;
  /** Hard cap on tokens the LLM may generate. */
  maxTokens: number;
  /** Only keep alias candidates that already appear as a word in the note. */
  requireInNote: boolean;
  /** Max number of aliases to add per run. */
  maxAliases: number;
}

export const DEFAULT_SETTINGS: AutoAliasSettings = {
  useLLM: false,
  apiBaseUrl: "http://127.0.0.1:11434/v1",
  apiKey: "",
  model: "qwen3.5:7b",
  maxTokens: 64,
  requireInNote: true,
  maxAliases: 8,
};