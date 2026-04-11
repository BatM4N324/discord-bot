import { REST, Routes } from 'discord.js';
import type { BotClient } from '../types.js';

export async function handleReady(client: BotClient): Promise<void> {
  const user = client.user!;
  console.log(`Logged in as ${user.tag}`);

  const token = process.env.DISCORD_BOT_TOKEN!;
  const rest = new REST().setToken(token);

  const commandData = [...client.commands.values()].map(c => c.data.toJSON());

  try {
    console.log(`Registering ${commandData.length} slash commands...`);
    await rest.put(Routes.applicationCommands(user.id), { body: commandData });
    console.log('Slash commands registered successfully.');
  } catch (err) {
    console.error('Failed to register slash commands:', err);
  }

  const logChannelId = process.env.LOG_CHANNEL_ID;
  const warnThreshold = process.env.WARN_THRESHOLD ?? '3';

  console.log('--- Bot Configuration ---');
  console.log(`Warn threshold: ${warnThreshold} warnings`);
  console.log(`Mod log channel: ${logChannelId ?? 'not configured (set LOG_CHANNEL_ID)'}`);
  console.log('Ready to moderate!');
}
