import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const LEVELS_FILE = join(DATA_DIR, 'levels.json');

export interface UserLevel {
  userId: string;
  guildId: string;
  xp: number;
  level: number;
  messages: number;
  lastXpTime: number;
}

type LevelsStore = Record<string, Record<string, UserLevel>>;

const XP_PER_MESSAGE_MIN = 15;
const XP_PER_MESSAGE_MAX = 25;
const XP_COOLDOWN_MS = 60_000;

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
  for (let l = 0; l < level; l++) {
    totalXpSoFar += totalXpForLevel(l);
  }
  const current = xp - totalXpSoFar;
  const needed = totalXpForLevel(level);
  return { current: Math.max(0, current), needed };
}

export function makeProgressBar(current: number, needed: number, length = 20): string {
  const filled = Math.round((current / needed) * length);
  const empty = length - filled;
  return '█'.repeat(Math.max(0, filled)) + '░'.repeat(Math.max(0, empty));
}

export function getUserLevel(guildId: string, userId: string): UserLevel {
  const data = load();
  return (
    data[guildId]?.[userId] ?? {
      userId,
      guildId,
      xp: 0,
      level: 0,
      messages: 0,
      lastXpTime: 0,
    }
  );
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
  const data = load();
  if (!data[guildId]) data[guildId] = {};

  const user = data[guildId][userId] ?? {
    userId,
    guildId,
    xp: 0,
    level: 0,
    messages: 0,
    lastXpTime: 0,
  };

  const now = Date.now();
  if (now - user.lastXpTime < XP_COOLDOWN_MS) {
    user.messages++;
    data[guildId][userId] = user;
    save(data);
    return null;
  }

  const gained = Math.floor(
    (Math.random() * (XP_PER_MESSAGE_MAX - XP_PER_MESSAGE_MIN) + XP_PER_MESSAGE_MIN) * multiplier,
  );
  user.xp += gained;
  user.messages++;
  user.lastXpTime = now;

  // Check for level up
  let leveledUp = false;
  let xpNeeded = totalXpForLevel(user.level);
  let xpForCurrentLevel = 0;
  for (let l = 0; l < user.level; l++) xpForCurrentLevel += totalXpForLevel(l);

  while (user.xp >= xpForCurrentLevel + xpNeeded) {
    user.level++;
    xpForCurrentLevel += xpNeeded;
    xpNeeded = totalXpForLevel(user.level);
    leveledUp = true;
  }

  data[guildId][userId] = user;
  save(data);
  return leveledUp ? user.level : null;
}

export function setUserXp(guildId: string, userId: string, xp: number): UserLevel {
  const data = load();
  if (!data[guildId]) data[guildId] = {};

  const user = data[guildId][userId] ?? {
    userId,
    guildId,
    xp: 0,
    level: 0,
    messages: 0,
    lastXpTime: 0,
  };

  user.xp = xp;
  // Recalculate level
  user.level = 0;
  let totalXp = 0;
  while (totalXp + totalXpForLevel(user.level) <= xp) {
    totalXp += totalXpForLevel(user.level);
    user.level++;
  }

  data[guildId][userId] = user;
  save(data);
  return user;
}

export function setUserLevel(guildId: string, userId: string, level: number): UserLevel {
  const data = load();
  if (!data[guildId]) data[guildId] = {};

  const user = data[guildId][userId] ?? {
    userId,
    guildId,
    xp: 0,
    level: 0,
    messages: 0,
    lastXpTime: 0,
  };

  user.level = level;
  // Set XP to the start of this level
  let totalXp = 0;
  for (let l = 0; l < level; l++) totalXp += totalXpForLevel(l);
  user.xp = totalXp;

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
