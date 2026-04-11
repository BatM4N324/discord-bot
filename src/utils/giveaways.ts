import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const GIVEAWAYS_FILE = path.join(DATA_DIR, 'giveaways.json');

export interface Giveaway {
  guildId: string;
  channelId: string;
  messageId: string;
  prize: string;
  winnerCount: number;
  endTime: string;
  ended: boolean;
  entries: string[];
  hostId: string;
}

let data: Record<string, Giveaway> = {};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): void {
  ensureDataDir();
  if (fs.existsSync(GIVEAWAYS_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(GIVEAWAYS_FILE, 'utf-8'));
    } catch {
      data = {};
    }
  }
}

function save(): void {
  ensureDataDir();
  fs.writeFileSync(GIVEAWAYS_FILE, JSON.stringify(data, null, 2));
}

load();

export function createGiveaway(giveaway: Giveaway): void {
  data[giveaway.messageId] = giveaway;
  save();
}

export function getGiveaway(messageId: string): Giveaway | undefined {
  return data[messageId];
}

export function updateGiveaway(messageId: string, updates: Partial<Giveaway>): void {
  if (data[messageId]) {
    data[messageId] = { ...data[messageId], ...updates };
    save();
  }
}

export function getAllActiveGiveaways(): Giveaway[] {
  return Object.values(data).filter(g => !g.ended);
}

export function toggleEntry(messageId: string, userId: string): 'added' | 'removed' | 'ended' {
  const giveaway = data[messageId];
  if (!giveaway) return 'ended';
  if (giveaway.ended) return 'ended';

  const idx = giveaway.entries.indexOf(userId);
  if (idx === -1) {
    giveaway.entries.push(userId);
    save();
    return 'added';
  } else {
    giveaway.entries.splice(idx, 1);
    save();
    return 'removed';
  }
}

export function pickWinners(giveaway: Giveaway): string[] {
  const entries = [...giveaway.entries];
  const winners: string[] = [];
  const count = Math.min(giveaway.winnerCount, entries.length);

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * entries.length);
    winners.push(entries[idx]);
    entries.splice(idx, 1);
  }

  return winners;
}

export function parseDuration(str: string): number | null {
  const match = str.match(/^(\d+)(s|m|h|d|w)$/i);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();

  const multipliers: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
    w: 604_800_000,
  };

  return value * (multipliers[unit] ?? 0);
}
