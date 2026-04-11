import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import type { BotClient, Command } from './types.js';
import { commands } from './commands/index.js';
import { handleReady } from './events/ready.js';
import { handleInteraction } from './events/interactionCreate.js';
import { handleGuildMemberAdd } from './events/guildMemberAdd.js';
import { handleMessage } from './events/messageCreate.js';
import { handleReactionAdd, handleReactionRemove } from './events/messageReactionAdd.js';
import { startScheduler } from './scheduler.js';

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error('ERROR: DISCORD_BOT_TOKEN environment variable is not set.');
  process.exit(1);
}

// Try to start with all intents; fall back gracefully if privileged intents are not enabled
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction,
  ],
}) as BotClient;

// Attach commands collection
client.commands = new Collection<string, Command>();
for (const command of commands) {
  client.commands.set(command.data.name, command);
}

// Register event handlers
client.once('ready', () => handleReady(client));

client.on('interactionCreate', interaction => {
  handleInteraction(client, interaction).catch(err => {
    console.error('Unhandled interaction error:', err);
  });
});

client.on('guildMemberAdd', member => {
  handleGuildMemberAdd(member).catch(err => {
    console.error('Unhandled guildMemberAdd error:', err);
  });
});

// Message Content Intent may not be enabled — handle gracefully
client.on('messageCreate', message => {
  handleMessage(message, true).catch(err => {
    console.error('Unhandled messageCreate error:', err);
  });
});

client.on('messageReactionAdd', (reaction, user) => {
  handleReactionAdd(reaction, user).catch(err => {
    console.error('Unhandled messageReactionAdd error:', err);
  });
});

client.on('messageReactionRemove', (reaction, user) => {
  handleReactionRemove(reaction, user).catch(err => {
    console.error('Unhandled messageReactionRemove error:', err);
  });
});

// Start the scheduler (giveaway auto-end + QOTD auto-post)
client.once('ready', () => startScheduler(client));

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down...');
  client.destroy();
  process.exit(0);
});

// Login
client.login(token).catch(err => {
  console.error('Failed to login:', err);
  process.exit(1);
});
