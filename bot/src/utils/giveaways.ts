import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const GIVEAWAYS_FILE = join(DATA_DIR, 'giveaways.json');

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

type GiveawaysStore = Record<string, Giveaway>;

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): GiveawaysStore {
  ensureDataDir();
  if (!existsSync(GIVEAWAYS_FILE)) return {};
  try {
    return JSON.parse(readFileSync(GIVEAWAYS_FILE, 'utf-8')) as GiveawaysStore;
  } catch {
    return {};
  }
}

function save(data: GiveawaysStore): void {
  ensureDataDir();
  writeFileSync(GIVEAWAYS_FILE, JSON.stringify(data, null, 2));
}

export function createGiveaway(giveaway: Giveaway): void {
  const data = load();
  data[giveaway.messageId] = giveaway;
  save(data);
}

export function getGiveaway(messageId: string): Giveaway | undefined {
  return load()[messageId];
}

export function updateGiveaway(messageId: string, updates: Partial<Giveaway>): void {
  const data = load();
  if (data[messageId]) {
    data[messageId] = { ...data[messageId], ...updates };
    save(data);
  }
}

export function getActiveGiveaways(): Giveaway[] {
  const data = load();
  return Object.values(data).filter(g => !g.ended);
}

export function toggleEntry(messageId: string, userId: string): 'added' | 'removed' | 'ended' {
  const data = load();
  const giveaway = data[messageId];
  if (!giveaway) return 'ended';
  if (giveaway.ended) return 'ended';

  const idx = giveaway.entries.indexOf(userId);
  if (idx === -1) {
    giveaway.entries.push(userId);
    save(data);
    return 'added';
  } else {
    giveaway.entries.splice(idx, 1);
    save(data);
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
