import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const WARNINGS_FILE = join(DATA_DIR, 'warnings.json');

export interface Warning {
  id: number;
  reason: string;
  moderator: string;
  timestamp: string;
}

type WarningsStore = Record<string, Record<string, Warning[]>>;

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): WarningsStore {
  ensureDataDir();
  if (!existsSync(WARNINGS_FILE)) return {};
  try {
    return JSON.parse(readFileSync(WARNINGS_FILE, 'utf-8')) as WarningsStore;
  } catch {
    return {};
  }
}

function save(data: WarningsStore): void {
  ensureDataDir();
  writeFileSync(WARNINGS_FILE, JSON.stringify(data, null, 2));
}

export function getWarnings(guildId: string, userId: string): Warning[] {
  const data = load();
  return data[guildId]?.[userId] ?? [];
}

export function addWarning(guildId: string, userId: string, reason: string, moderator: string): Warning[] {
  const data = load();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) data[guildId][userId] = [];

  const warnings = data[guildId][userId];
  const id = warnings.length > 0 ? Math.max(...warnings.map(w => w.id)) + 1 : 1;
  warnings.push({ id, reason, moderator, timestamp: new Date().toISOString() });
  save(data);
  return warnings;
}

export function clearWarnings(guildId: string, userId: string): void {
  const data = load();
  if (data[guildId]) {
    delete data[guildId][userId];
    save(data);
  }
}
