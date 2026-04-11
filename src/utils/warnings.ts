import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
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

export function addWarning(guildId: string, userId: string, reason: string, moderator: string): Warning[] {
  const data = load();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) data[guildId][userId] = [];
  const id = (data[guildId][userId].length > 0 ? Math.max(...data[guildId][userId].map(w => w.id)) : 0) + 1;
  data[guildId][userId].push({ id, reason, moderator, timestamp: new Date().toISOString() });
  save(data);
  return data[guildId][userId];
}

export function getWarnings(guildId: string, userId: string): Warning[] {
  const data = load();
  return data[guildId]?.[userId] ?? [];
}

export function clearWarnings(guildId: string, userId: string): void {
  const data = load();
  if (data[guildId]) {
    delete data[guildId][userId];
    save(data);
  }
}
