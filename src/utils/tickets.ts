import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const TICKETS_FILE = path.join(DATA_DIR, 'tickets.json');

export interface Ticket {
  guildId: string;
  channelId: string;
  userId: string;
  createdAt: string;
}

// Maps channelId -> Ticket
let data: Record<string, Ticket> = {};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load(): void {
  ensureDataDir();
  if (fs.existsSync(TICKETS_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(TICKETS_FILE, 'utf-8'));
    } catch {
      data = {};
    }
  }
}

function save(): void {
  ensureDataDir();
  fs.writeFileSync(TICKETS_FILE, JSON.stringify(data, null, 2));
}

load();

export function getTicket(channelId: string): Ticket | undefined {
  return data[channelId];
}

export function createTicket(ticket: Ticket): void {
  data[ticket.channelId] = ticket;
  save();
}

export function deleteTicket(channelId: string): void {
  delete data[channelId];
  save();
}
