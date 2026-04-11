import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const CONFIG_FILE = join(DATA_DIR, 'guild-config.json');

export interface ApplicationPosition {
  name: string;
  questions: string[];
}

export interface GuildConfig {
  // Moderation
  warn_threshold: number;
  log_channel?: string;

  // Welcome
  welcome_channel?: string;
  welcome_enabled: boolean;
  welcome_message: string;

  // Modmail
  modmail_category?: string;
  modmail_threads: Record<string, string>;

  // Tickets
  ticket_category?: string;
  ticket_panel_channel?: string;
  ticket_panel_message?: string;
  ticket_log_channel?: string;

  // Starboard
  starboard_channel?: string;
  starboard_threshold: number;

  // QOTD
  qotd_channel?: string;
  qotd_hour: number;
  qotd_last_date?: string;

  // Leveling
  level_channel?: string;
  level_announce: boolean;
  xp_multiplier: number;
  level_roles: Record<string, string>;

  // Applications
  application_channel?: string;
  application_positions: ApplicationPosition[];

  // Verification
  verification_role?: string;
  verification_channel?: string;
  unverified_role?: string;
}

const DEFAULT_CONFIG: GuildConfig = {
  warn_threshold: 3,
  welcome_enabled: false,
  welcome_message: 'Welcome {mention} to **{server}**! You are member #{count}.',
  modmail_threads: {},
  starboard_threshold: 3,
  qotd_hour: 9,
  level_announce: true,
  xp_multiplier: 1,
  level_roles: {},
  application_positions: [],
};

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadConfigs(): Record<string, GuildConfig> {
  ensureDataDir();
  if (!existsSync(CONFIG_FILE)) return {};
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8')) as Record<string, GuildConfig>;
  } catch {
    return {};
  }
}

function saveConfigs(configs: Record<string, GuildConfig>): void {
  ensureDataDir();
  writeFileSync(CONFIG_FILE, JSON.stringify(configs, null, 2));
}

export function getGuildConfig(guildId: string): GuildConfig {
  const configs = loadConfigs();
  return { ...DEFAULT_CONFIG, ...configs[guildId] };
}

export function updateGuildConfig(guildId: string, updates: Partial<GuildConfig>): GuildConfig {
  const configs = loadConfigs();
  const current = { ...DEFAULT_CONFIG, ...configs[guildId] };
  const updated = { ...current, ...updates };
  configs[guildId] = updated;
  saveConfigs(configs);
  return updated;
}
