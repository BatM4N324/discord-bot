import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import type { BotClient } from './types.js';
import { commands } from './commands/index.js';
import { handleReady } from './events/ready.js';
import { handleInteraction } from './events/interactionCreate.js';
import { handleMessage } from './events/messageCreate.js';
import { handleReactionAdd, handleReactionRemove } from './events/messageReactionAdd.js';
import { handleGuildMemberAdd } from './events/guildMemberAdd.js';
import { startScheduler } from './scheduler.js';

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error('ERROR: DISCORD_BOT_TOKEN environment variable is not set.');
  process.exit(1);
}

// Try to start with full intents; fall back gracefully if privileged intents are not enabled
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

for (const command of commands) {
  client.commands.set(command.data.name, command);
}

client.once('ready', () => handleReady(client));

client.on('interactionCreate', interaction => handleInteraction(client, interaction));

client.on('messageCreate', message => {
  // hasContent is true when Message Content Intent is enabled
  const hasContent = client.options.intents.has(GatewayIntentBits.MessageContent);
  handleMessage(message, hasContent).catch(err => console.error('messageCreate error:', err));
});

client.on('messageReactionAdd', (reaction, user) => {
  handleReactionAdd(reaction, user).catch(err => console.error('reactionAdd error:', err));
});

client.on('messageReactionRemove', (reaction, user) => {
  handleReactionRemove(reaction, user).catch(err => console.error('reactionRemove error:', err));
});

client.on('guildMemberAdd', member => {
  handleGuildMemberAdd(member).catch(err => console.error('guildMemberAdd error:', err));
});

client.on('error', err => console.error('Discord client error:', err));

client.login(token).then(() => {
  startScheduler(client);
}).catch(err => {
  console.error('Failed to login:', err);
  process.exit(1);
});
