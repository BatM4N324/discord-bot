# Discord Moderation Bot

A comprehensive Discord bot built with **discord.js v14**, **TypeScript**, and **tsx**.

## Location
`artifacts/discord-bot/`

## Setup
1. `DISCORD_BOT_TOKEN` must be set in Replit Secrets
2. Go to **Discord Developer Portal** → Your App → **Bot** → **Privileged Gateway Intents**
   - Enable **Server Members Intent** (welcome system, member join events)
   - Enable **Message Content Intent** (XP tracking, bad-word filter, modmail relay)
3. Bot starts automatically via the "Discord Moderation Bot" workflow

## Commands (32 total)

### Moderation
| Command | Permission |
|---|---|
| `/kick <user> [reason]` | Kick Members |
| `/ban <user> [reason] [days]` | Ban Members |
| `/unban <user_id>` | Ban Members |
| `/timeout <user> <duration>` | Moderate Members |
| `/untimeout <user>` | Moderate Members |
| `/warn <user> <reason>` | Kick Members |
| `/warnings <user>` | Kick Members |
| `/clearwarnings <user>` | Administrator |
| `/purge <amount> [user]` | Manage Messages |
| `/slowmode <seconds> [channel]` | Manage Channels |
| `/lock channel/unlock [channel]` | Manage Channels |
| `/nick <user> [nickname]` | Manage Nicknames |
| `/role add/remove/info` | Manage Roles |

### Info & Utility
| Command | Permission |
|---|---|
| `/userinfo [user]` | Everyone |
| `/serverinfo` | Everyone |
| `/avatar [user]` | Everyone |
| `/botinfo` | Everyone |
| `/ping` | Everyone |
| `/embed [channel]` | Manage Messages |
| `/announce <channel>` | Manage Messages |
| `/help` | Everyone |

### Community Systems
| Command | Permission |
|---|---|
| `/giveaway start/end/reroll` | Manage Guild |
| `/starboard setup/threshold/disable/status` | Manage Guild |
| `/qotd setup/post/disable` | Manage Guild |

### Leveling
| Command | Permission |
|---|---|
| `/level rank/leaderboard` | Everyone |
| `/level setxp/setlevel/reset` | Administrator |
| `/level addrole/removerole/setup` | Administrator |

### Modmail & Tickets
| Command | Permission |
|---|---|
| `/modmail setup/close/status` | Manage Guild |
| `/ticket setup/close/add/remove` | Varies |

### Applications
| Command | Permission |
|---|---|
| `/application addposition/removeposition` | Administrator |
| `/application setchannel/apply/list` | Varies |

### Welcome & Verification
| Command | Permission |
|---|---|
| `/welcome setup/message/test/disable/status` | Manage Guild |
| `/verification setup/status/disable` | Manage Guild |

### Roblox
| Command | Permission |
|---|---|
| `/roblox user <username>` | Everyone |

## Data Storage
All data stored as JSON in `artifacts/discord-bot/data/`:
- `warnings.json` — user warnings per guild
- `guild-config.json` — all system configurations per guild
- `levels.json` — XP/level data per user per guild
- `giveaways.json` — giveaway entries and state
- `starboard.json` — starred message tracking
- `tickets.json` — active ticket channels

## Optional Environment Variables
- `LOG_CHANNEL_ID` — channel ID for mod action logs
- `BAD_WORDS` — comma-separated list for word filter (requires Message Content Intent)
- `WARN_THRESHOLD` — auto-ban trigger count (default: 3)

## Architecture
- `src/index.ts` — entry point, client setup, graceful intent fallback
- `src/commands/` — one file per command
- `src/events/` — event handlers (messageCreate, interactionCreate, guildMemberAdd, reactions)
- `src/utils/` — config, levels, giveaways, starboard, tickets utilities
- `src/scheduler.ts` — giveaway auto-end + QOTD auto-post (every 30s check)
