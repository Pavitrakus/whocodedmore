import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type Credentials = {
  access_token: string;
  refresh_token?: string;
  handle?: string;
  /** Optional GitHub PAT / provider token for repo language counts. */
  github_token?: string;
};

const DIR = path.join(os.homedir(), ".whocodedmore");
const FILE = path.join(DIR, "credentials.json");
const CONFIG = path.join(DIR, "config.json");

/** Config/cache dir for usage readers (native parse cache, LiteLLM prices). */
export function defaultConfigDir(): string {
  const override = process.env.WHOCODEDMORE_CONFIG_DIR?.trim();
  if (override) return override;
  return DIR;
}

/** Production API — overridden by WHOCODEDMORE_API or local config */
export const DEFAULT_API =
  process.env.WHOCODEDMORE_API || "https://whocodedmore.com";

export type Config = {
  dirs: string[];
  apiUrl: string;
};

export function ensureDir() {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
}

export function loadCredentials(): Credentials | null {
  try {
    if (!fs.existsSync(FILE)) return null;
    return JSON.parse(fs.readFileSync(FILE, "utf8")) as Credentials;
  } catch {
    return null;
  }
}

export function saveCredentials(creds: Credentials) {
  ensureDir();
  fs.writeFileSync(FILE, JSON.stringify(creds, null, 2), { mode: 0o600 });
}

export function clearCredentials() {
  if (fs.existsSync(FILE)) fs.unlinkSync(FILE);
}

export function loadConfig(): Config {
  const defaults: Config = { dirs: [], apiUrl: DEFAULT_API };
  try {
    if (!fs.existsSync(CONFIG)) return defaults;
    const loaded = { ...defaults, ...JSON.parse(fs.readFileSync(CONFIG, "utf8")) };
    // Migrate earlier preview deployments to the production domain
    if (
      typeof loaded.apiUrl === "string" &&
      loaded.apiUrl.includes("whocodedmore-pavitrakus-projects.vercel.app")
    ) {
      loaded.apiUrl = DEFAULT_API;
      saveConfig({ apiUrl: DEFAULT_API });
    }
    return loaded;
  } catch {
    return defaults;
  }
}

export function saveConfig(config: Partial<Config>) {
  ensureDir();
  const next = { ...loadConfig(), ...config };
  fs.writeFileSync(CONFIG, JSON.stringify(next, null, 2));
  return next;
}
