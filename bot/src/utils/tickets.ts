import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
const TICKETS_FILE = join(DATA_DIR, 'tickets.json');

export interface Ticket {
  guildId: string;
  channelId: string;
  userId: string;
  createdAt: string;
}

type TicketsStore = Record<string, Ticket>;

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): TicketsStore {
  ensureDataDir();
  if (!existsSync(TICKETS_FILE)) return {};
  try {
    return JSON.parse(readFileSync(TICKETS_FILE, 'utf-8')) as TicketsStore;
  } catch {
    return {};
  }
}

function save(data: TicketsStore): void {
  ensureDataDir();
  writeFileSync(TICKETS_FILE, JSON.stringify(data, null, 2));
}

export function getTicket(channelId: string): Ticket | undefined {
  return load()[channelId];
}

export function createTicket(ticket: Ticket): void {
  const data = load();
  data[ticket.channelId] = ticket;
  save(data);
}

export function deleteTicket(channelId: string): void {
  const data = load();
  delete data[channelId];
  save(data);
}
