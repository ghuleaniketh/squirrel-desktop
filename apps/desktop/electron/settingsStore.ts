import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_SQUIRREL_SETTINGS,
  isValidSettingPatch,
  validateSquirrelSettings,
} from "@squirrel/core";
import type { SquirrelSettings } from "@squirrel/shared-types";

export class SettingsStore {
  private readonly filePath: string;
  private current: SquirrelSettings;

  constructor(userDataDir: string) {
    this.filePath = path.join(userDataDir, "squirrel-settings.json");
    this.current = this.loadFromDisk();
  }

  getFilePath(): string {
    return this.filePath;
  }

  get(): SquirrelSettings {
    return { ...this.current };
  }

  update(
    patch: Partial<Omit<SquirrelSettings, "schemaVersion">>
  ): SquirrelSettings {
    if (!isValidSettingPatch(patch)) {
      throw new Error("Invalid settings patch.");
    }
    this.current = validateSquirrelSettings({
      ...this.current,
      ...patch,
      schemaVersion: 1,
    });
    this.saveToDisk();
    return this.get();
  }

  reset(): SquirrelSettings {
    this.current = { ...DEFAULT_SQUIRREL_SETTINGS };
    this.saveToDisk();
    return this.get();
  }

  private migrate(raw: unknown): SquirrelSettings {
    // Future schema migrations can transform v0/v2 shapes here before validation.
    return validateSquirrelSettings(raw);
  }

  private loadFromDisk(): SquirrelSettings {
    try {
      if (!fs.existsSync(this.filePath)) {
        const defaults = { ...DEFAULT_SQUIRREL_SETTINGS };
        this.writeFile(defaults);
        return defaults;
      }
      const raw = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
      return this.migrate(raw);
    } catch {
      return { ...DEFAULT_SQUIRREL_SETTINGS };
    }
  }

  private saveToDisk(): void {
    try {
      this.writeFile(this.current);
    } catch {
      // Ignore transient disk write errors without crashing companion
    }
  }

  private writeFile(data: SquirrelSettings): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
  }
}
