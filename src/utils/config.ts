import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const CONFIG_FILE = path.join(DATA_DIR, 'guild-config.json');

export interface GuildConfig {
  // Moderation
  log_channel?: string;
  warn_threshold: number;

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

  // Leveling
  level_channel?: string;
  level_announce: boolean;
  xp_multiplier: number;
  level_roles: Record<string, string>;

  // Giveaways (handled separately)

  // Starboard
  starboard_channel?: string;
  starboard_threshold: number;

  // QOTD
  qotd_channel?: string;
  qotd_hour: number;
  qotd_last_date?: string;

  // Verification
  verification_role?: string;
  verification_channel?: string;
  unverified_role?: string;

  // Applications
  application_channel?: string;
  application_positions: Array<{ name: string; questions: string[] }>;
}

const DEFAULT_CONFIG: GuildConfig = {
  warn_threshold: 3,
  welcome_enabled: false,
  welcome_message: 'Welcome {mention} to **{server}**! You are member #{count}.',
  modmail_threads: {},
  level_announce: true,
  xp_multiplier: 1,
  level_roles: {},
  starboard_threshold: 3,
  qotd_hour: 9,
  application_positions: [],
};

let configs: Record<string, GuildConfig> = {};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadConfigs(): void {
  ensureDataDir();
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      configs = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    } catch {
      configs = {};
    }
  }
}

function saveConfigs(): void {
  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(configs, null, 2));
}

loadConfigs();

export function getGuildConfig(guildId: string): GuildConfig {
  if (!configs[guildId]) {
    configs[guildId] = { ...DEFAULT_CONFIG, modmail_threads: {}, level_roles: {}, application_positions: [] };
    saveConfigs();
  }
  // Merge with defaults to handle missing keys from older configs
  return { ...DEFAULT_CONFIG, ...configs[guildId] };
}

export function updateGuildConfig(guildId: string, updates: Partial<GuildConfig>): void {
  configs[guildId] = { ...getGuildConfig(guildId), ...updates };
  saveConfigs();
}
