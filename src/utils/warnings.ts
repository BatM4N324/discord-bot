import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const WARNINGS_FILE = path.join(DATA_DIR, 'warnings.json');

export interface Warning {
  id: number;
  reason: string;
  moderator: string;
  timestamp: string;
}

type WarningsData = Record<string, Record<string, Warning[]>>;

let data: WarningsData = {};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): void {
  ensureDataDir();
  if (fs.existsSync(WARNINGS_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(WARNINGS_FILE, 'utf-8'));
    } catch {
      data = {};
    }
  }
}

function save(): void {
  ensureDataDir();
  fs.writeFileSync(WARNINGS_FILE, JSON.stringify(data, null, 2));
}

load();

export function getWarnings(guildId: string, userId: string): Warning[] {
  return data[guildId]?.[userId] ?? [];
}

export function addWarning(guildId: string, userId: string, reason: string, moderator: string): Warning[] {
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) data[guildId][userId] = [];

  const existing = data[guildId][userId];
  const id = existing.length > 0 ? Math.max(...existing.map(w => w.id)) + 1 : 1;

  existing.push({ id, reason, moderator, timestamp: new Date().toISOString() });
  save();
  return existing;
}

export function clearWarnings(guildId: string, userId: string): void {
  if (data[guildId]) {
    delete data[guildId][userId];
    save();
  }
}
