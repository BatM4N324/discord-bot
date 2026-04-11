import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const STARBOARD_FILE = path.join(DATA_DIR, 'starboard.json');

// Maps guildId -> originalMessageId -> starboardMessageId
type StarboardData = Record<string, Record<string, string>>;

let data: StarboardData = {};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): void {
  ensureDataDir();
  if (fs.existsSync(STARBOARD_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(STARBOARD_FILE, 'utf-8'));
    } catch {
      data = {};
    }
  }
}

function save(): void {
  ensureDataDir();
  fs.writeFileSync(STARBOARD_FILE, JSON.stringify(data, null, 2));
}

load();

export function getStarboardEntry(guildId: string, messageId: string): string | undefined {
  return data[guildId]?.[messageId];
}

export function setStarboardEntry(guildId: string, messageId: string, starboardMessageId: string): void {
  if (!data[guildId]) data[guildId] = {};
  data[guildId][messageId] = starboardMessageId;
  save();
}

export function deleteStarboardEntry(guildId: string, messageId: string): void {
  if (data[guildId]) {
    delete data[guildId][messageId];
    save();
  }
}
