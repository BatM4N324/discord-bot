import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const STARBOARD_FILE = join(DATA_DIR, 'starboard.json');

// Maps guildId -> originalMessageId -> starboardMessageId
type StarboardStore = Record<string, Record<string, string>>;

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): StarboardStore {
  ensureDataDir();
  if (!existsSync(STARBOARD_FILE)) return {};
  try {
    return JSON.parse(readFileSync(STARBOARD_FILE, 'utf-8')) as StarboardStore;
  } catch {
    return {};
  }
}

function save(data: StarboardStore): void {
  ensureDataDir();
  writeFileSync(STARBOARD_FILE, JSON.stringify(data, null, 2));
}

export function getStarboardEntry(guildId: string, messageId: string): string | undefined {
  return load()[guildId]?.[messageId];
}

export function setStarboardEntry(guildId: string, messageId: string, starboardMessageId: string): void {
  const data = load();
  if (!data[guildId]) data[guildId] = {};
  data[guildId][messageId] = starboardMessageId;
  save(data);
}

export function deleteStarboardEntry(guildId: string, messageId: string): void {
  const data = load();
  if (data[guildId]) {
    delete data[guildId][messageId];
    save(data);
  }
}
