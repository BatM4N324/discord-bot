import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const LEVELS_FILE = path.join(DATA_DIR, 'levels.json');

export interface UserLevel {
  userId: string;
  xp: number;
  level: number;
  messages: number;
}

type LevelsData = Record<string, Record<string, UserLevel>>;

let data: LevelsData = {};

const XP_PER_MESSAGE_MIN = 15;
const XP_PER_MESSAGE_MAX = 25;
const XP_COOLDOWN_MS = 60_000;
const cooldowns = new Map<string, number>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): void {
  ensureDataDir();
  if (fs.existsSync(LEVELS_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(LEVELS_FILE, 'utf-8'));
    } catch {
      data = {};
    }
  }
}

function save(): void {
  ensureDataDir();
  fs.writeFileSync(LEVELS_FILE, JSON.stringify(data, null, 2));
}

load();

export function totalXpForLevel(level: number): number {
  // XP needed to reach a given level (cumulative)
  return Math.floor(5 * Math.pow(level, 2) + 50 * level + 100) * level;
}

export function xpForNextLevel(level: number): number {
  return Math.floor(5 * Math.pow(level, 2) + 50 * level + 100);
}

export function xpProgress(totalXp: number, level: number): { current: number; needed: number } {
  const xpAtCurrentLevel = totalXpForLevel(level);
  const needed = xpForNextLevel(level);
  const current = totalXp - xpAtCurrentLevel;
  return { current: Math.max(0, current), needed };
}

export function makeProgressBar(current: number, needed: number, length = 20): string {
  const filled = Math.round((current / needed) * length);
  const empty = length - filled;
  return '█'.repeat(Math.max(0, filled)) + '░'.repeat(Math.max(0, empty));
}

export function getUserLevel(guildId: string, userId: string): UserLevel {
  return data[guildId]?.[userId] ?? { userId, xp: 0, level: 0, messages: 0 };
}

export function getUserRank(guildId: string, userId: string): number {
  const lb = getLeaderboard(guildId);
  const idx = lb.findIndex(u => u.userId === userId);
  return idx === -1 ? -1 : idx + 1;
}

export function getLeaderboard(guildId: string): UserLevel[] {
  const users = Object.values(data[guildId] ?? {});
  return users.sort((a, b) => b.xp - a.xp || b.level - a.level);
}

export function addXp(guildId: string, userId: string, multiplier = 1): number | null {
  const key = `${guildId}:${userId}`;
  const now = Date.now();
  const last = cooldowns.get(key) ?? 0;

  if (now - last < XP_COOLDOWN_MS) return null;
  cooldowns.set(key, now);

  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { userId, xp: 0, level: 0, messages: 0 };
  }

  const user = data[guildId][userId];
  const xpGain = Math.floor(
    (Math.random() * (XP_PER_MESSAGE_MAX - XP_PER_MESSAGE_MIN) + XP_PER_MESSAGE_MIN) * multiplier,
  );

  user.xp += xpGain;
  user.messages += 1;

  // Check for level up
  let leveledUp = false;
  while (user.xp >= totalXpForLevel(user.level + 1)) {
    user.level += 1;
    leveledUp = true;
  }

  save();
  return leveledUp ? user.level : null;
}

export function setUserXp(guildId: string, userId: string, xp: number): UserLevel {
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { userId, xp: 0, level: 0, messages: 0 };
  }

  const user = data[guildId][userId];
  user.xp = xp;
  user.level = 0;
  while (user.xp >= totalXpForLevel(user.level + 1)) {
    user.level += 1;
  }

  save();
  return user;
}

export function setUserLevel(guildId: string, userId: string, level: number): UserLevel {
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { userId, xp: 0, level: 0, messages: 0 };
  }

  const user = data[guildId][userId];
  user.level = level;
  user.xp = totalXpForLevel(level);

  save();
  return user;
}

export function resetUserLevel(guildId: string, userId: string): void {
  if (data[guildId]?.[userId]) {
    data[guildId][userId] = { userId, xp: 0, level: 0, messages: 0 };
    save();
  }
}
