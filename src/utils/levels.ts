import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const LEVELS_FILE = join(DATA_DIR, 'levels.json');

export interface UserLevel {
  userId: string;
  guildId: string;
  xp: number;
  level: number;
  messages: number;
}

type LevelsStore = Record<string, Record<string, UserLevel>>;

const XP_PER_MESSAGE_MIN = 15;
const XP_PER_MESSAGE_MAX = 25;
const XP_COOLDOWN_MS = 60_000;
const cooldowns = new Map<string, number>();

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): LevelsStore {
  ensureDataDir();
  if (!existsSync(LEVELS_FILE)) return {};
  try {
    return JSON.parse(readFileSync(LEVELS_FILE, 'utf-8')) as LevelsStore;
  } catch {
    return {};
  }
}

function save(data: LevelsStore): void {
  ensureDataDir();
  writeFileSync(LEVELS_FILE, JSON.stringify(data, null, 2));
}

export function totalXpForLevel(level: number): number {
  return 5 * level * level + 50 * level + 100;
}

export function xpProgress(xp: number, level: number): { current: number; needed: number } {
  let totalXpSoFar = 0;
  for (let i = 0; i < level; i++) {
    totalXpSoFar += totalXpForLevel(i);
  }
  const current = xp - totalXpSoFar;
  const needed = totalXpForLevel(level);
  return { current: Math.max(0, current), needed };
}

export function makeProgressBar(current: number, needed: number, length = 20): string {
  const filled = Math.round((current / needed) * length);
  return '█'.repeat(filled) + '░'.repeat(length - filled);
}

export function getUserLevel(guildId: string, userId: string): UserLevel {
  const data = load();
  return data[guildId]?.[userId] ?? { userId, guildId, xp: 0, level: 0, messages: 0 };
}

export function getUserRank(guildId: string, userId: string): number {
  const lb = getLeaderboard(guildId);
  const idx = lb.findIndex(u => u.userId === userId);
  return idx === -1 ? -1 : idx + 1;
}

export function getLeaderboard(guildId: string): UserLevel[] {
  const data = load();
  const guild = data[guildId] ?? {};
  return Object.values(guild).sort((a, b) => b.xp - a.xp);
}

export function addXp(guildId: string, userId: string, multiplier = 1): number | null {
  const key = `${guildId}:${userId}`;
  const now = Date.now();
  if ((cooldowns.get(key) ?? 0) + XP_COOLDOWN_MS > now) return null;
  cooldowns.set(key, now);

  const data = load();
  if (!data[guildId]) data[guildId] = {};
  const user = data[guildId][userId] ?? { userId, guildId, xp: 0, level: 0, messages: 0 };

  const earned = Math.floor(
    (Math.random() * (XP_PER_MESSAGE_MAX - XP_PER_MESSAGE_MIN) + XP_PER_MESSAGE_MIN) * multiplier,
  );
  user.xp += earned;
  user.messages += 1;

  // Level up check
  let leveledUp = false;
  while (user.xp >= getTotalXpForLevel(user.level + 1)) {
    user.level += 1;
    leveledUp = true;
  }

  data[guildId][userId] = user;
  save(data);
  return leveledUp ? user.level : null;
}

function getTotalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 0; i < level; i++) {
    total += totalXpForLevel(i);
  }
  return total;
}

export function setUserXp(guildId: string, userId: string, xp: number): UserLevel {
  const data = load();
  if (!data[guildId]) data[guildId] = {};
  const user = data[guildId][userId] ?? { userId, guildId, xp: 0, level: 0, messages: 0 };
  user.xp = xp;
  // Recalculate level
  user.level = 0;
  while (user.xp >= getTotalXpForLevel(user.level + 1)) {
    user.level += 1;
  }
  data[guildId][userId] = user;
  save(data);
  return user;
}

export function setUserLevel(guildId: string, userId: string, level: number): UserLevel {
  const data = load();
  if (!data[guildId]) data[guildId] = {};
  const user = data[guildId][userId] ?? { userId, guildId, xp: 0, level: 0, messages: 0 };
  user.level = level;
  user.xp = getTotalXpForLevel(level);
  data[guildId][userId] = user;
  save(data);
  return user;
}

export function resetUserLevel(guildId: string, userId: string): void {
  const data = load();
  if (data[guildId]) {
    delete data[guildId][userId];
    save(data);
  }
}
