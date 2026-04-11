import kick from './kick.js';
import ban from './ban.js';
import unban from './unban.js';
import timeout from './timeout.js';
import untimeout from './untimeout.js';
import warn from './warn.js';
import warnings from './warnings.js';
import clearwarnings from './clearwarnings.js';
import purge from './purge.js';
import userinfo from './userinfo.js';
import giveaway from './giveaway.js';
import modmail from './modmail.js';
import ticket from './ticket.js';
import application from './application.js';
import embed from './embed.js';
import starboard from './starboard.js';
import qotd from './qotd.js';
import level from './level.js';
import welcome from './welcome.js';
import ping from './ping.js';
import serverinfo from './serverinfo.js';
import avatar from './avatar.js';
import botinfo from './botinfo.js';
import help from './help.js';
import slowmode from './slowmode.js';
import lock from './lock.js';
import roleCmd from './role.js';
import announce from './announce.js';
import nick from './nick.js';
import verification from './verification.js';
import roblox from './roblox.js';
import type { Command } from '../types.js';

export const commands: Command[] = [
  kick, ban, unban, timeout, untimeout, warn, warnings, clearwarnings, purge, userinfo,
  giveaway, modmail, ticket, application, embed, starboard, qotd, level, welcome,
  ping, serverinfo, avatar, botinfo, help, slowmode, lock, roleCmd, announce, nick,
  verification, roblox,
];
