import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import type { BotClient } from './types.js';
import { commands } from './commands/index.js';
import { handleReady } from './events/ready.js';
import { handleInteraction } from './events/interactionCreate.js';
import { handleMessage } from './events/messageCreate.js';
import { handleGuildMemberAdd } from './events/guildMemberAdd.js';
import { handleReactionAdd, handleReactionRemove } from './events/messageReactionAdd.js';
import { startScheduler } from './scheduler.js';

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('DISCORD_TOKEN environment variable is not set.');
  process.exit(1);
}

// Try to enable all intents; gracefully fall back if privileged intents are not enabled
const intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.GuildMessageReactions,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.DirectMessages,
];

const client = new Client({
  intents,
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
}) as BotClient;

client.commands = new Collection();

// Register all commands
for (const command of commands) {
  client.commands.set(command.data.name, command);
}

// Event: Ready
client.once('ready', async () => {
  await handleReady(client);
  startScheduler(client);
});

// Event: Interaction
client.on('interactionCreate', async (interaction) => {
  try {
    await handleInteraction(client, interaction);
  } catch (err) {
    console.error('Unhandled interaction error:', err);
  }
});

// Event: Message (with graceful intent fallback)
let hasMessageContent = true;
client.on('messageCreate', async (message) => {
  try {
    await handleMessage(message, hasMessageContent);
  } catch (err) {
    console.error('Message handler error:', err);
  }
});

// Event: Guild member join
client.on('guildMemberAdd', async (member) => {
  try {
    await handleGuildMemberAdd(member);
  } catch (err) {
    console.error('GuildMemberAdd handler error:', err);
  }
});

// Event: Reaction add
client.on('messageReactionAdd', async (reaction, user) => {
  try {
    await handleReactionAdd(reaction, user);
  } catch (err) {
    console.error('ReactionAdd handler error:', err);
  }
});

// Event: Reaction remove
client.on('messageReactionRemove', async (reaction, user) => {
  try {
    await handleReactionRemove(reaction, user);
  } catch (err) {
    console.error('ReactionRemove handler error:', err);
  }
});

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
client.login(token).catch((err) => {
  console.error('Failed to login:', err);
  process.exit(1);
});
