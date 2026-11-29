import { Plugin, Editor, MarkdownView, MarkdownFileInfo, Notice, PluginSettingTab, Setting } from "obsidian";
import { AutoAliasSettings, DEFAULT_SETTINGS } from "./types";
import { generateCandidates } from "./candidates";
import { setAliases } from "./frontmatter";

export default class AutoAliasPlugin extends Plugin {
  settings!: AutoAliasSettings;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addCommand({
      id: "auto-alias-generate",
      name: "Generate aliases for current note",
      editorCallback: (editor: Editor, view: MarkdownView | MarkdownFileInfo) =>
        this.generateAliases(editor, view as MarkdownView),
    });
    this.addSettingTab(new AutoAliasSettingTab(this));
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async generateAliases(editor: Editor, view: MarkdownView): Promise<void> {
    const file = view.file;
    if (!file) {
      new Notice("No file open");
      return;
    }

    const base = file.basename;
    if (!base) {
      new Notice("Note has no name");
      return;
    }

    const body = editor.getValue();
    try {
      const { aliases } = await generateCandidates(base, body, this.settings);
      if (aliases.length === 0) {
        new Notice(`No aliases found for "${base}"`);
        return;
      }
      const added = setAliases(editor, aliases.slice(0, this.settings.maxAliases), true);
      if (added > 0) {
        const msg = `Added ${added} alias${added === 1 ? "" : "es"}: ${aliases.slice(0, added).join(", ")}`;
        new Notice(msg);
      } else {
        new Notice("Aliases already present");
      }
    } catch (err) {
      console.error(err);
      new Notice(`Failed: ${(err as Error).message}`);
    }
  }
}

class AutoAliasSettingTab extends PluginSettingTab {
  plugin: AutoAliasPlugin;

  constructor(plugin: AutoAliasPlugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    this.containerEl.empty();
    this.containerEl.createEl("h2", { text: "Auto Alias" });

    new Setting(this.containerEl)
      .setName("Use LLM (OpenAI-compatible)")
      .setDesc("Generate additional aliases like 'quantify', 'quantified', etc.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.useLLM).onChange(async (v) => {
          this.plugin.settings.useLLM = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(this.containerEl)
      .setName("API base URL")
      .setDesc("Base URL of the OpenAI-compatible API, e.g. http://127.0.0.1:11434/v1 or https://api.openai.com/v1")
      .addText((text) =>
        text.setValue(this.plugin.settings.apiBaseUrl).onChange(async (v) => {
          this.plugin.settings.apiBaseUrl = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(this.containerEl)
      .setName("API key")
      .setDesc("API key (leave empty for local endpoints like Ollama)")
      .addText((text) =>
        text
          .setValue(this.plugin.settings.apiKey)
          .setPlaceholder("sk-... or leave empty")
          .onChange(async (v) => {
            this.plugin.settings.apiKey = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(this.containerEl)
      .setName("Model")
      .setDesc("Model name, e.g. gpt-4o-mini, qwen3.5:7b, llama3.1")
      .addText((text) =>
        text.setValue(this.plugin.settings.model).onChange(async (v) => {
          this.plugin.settings.model = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(this.containerEl)
      .setName("Max tokens")
      .setDesc("Maximum tokens the LLM may generate")
      .addText((text) =>
        text
          .setValue(String(this.plugin.settings.maxTokens))
          .setPlaceholder("64")
          .onChange(async (v) => {
            const n = parseInt(v, 10);
            if (!isNaN(n)) {
              this.plugin.settings.maxTokens = n;
              await this.plugin.saveSettings();
            }
          })
      );

    new Setting(this.containerEl)
      .setName("Require candidate in note body")
      .setDesc("Only accept LLM aliases that already appear as words in the note")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.requireInNote).onChange(async (v) => {
          this.plugin.settings.requireInNote = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(this.containerEl)
      .setName("Max aliases per run")
      .setDesc("Hard cap on how many aliases are added")
      .addText((text) =>
        text
          .setValue(String(this.plugin.settings.maxAliases))
          .setPlaceholder("8")
          .onChange(async (v) => {
            const n = parseInt(v, 10);
            if (!isNaN(n)) {
              this.plugin.settings.maxAliases = n;
              await this.plugin.saveSettings();
            }
          })
      );
  }
}