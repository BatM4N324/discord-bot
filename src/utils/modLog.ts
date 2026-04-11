import { EmbedBuilder, TextChannel } from 'discord.js';
import type { BotClient } from '../types.js';
import { getGuildConfig } from './config.js';

export interface ModLogEntry {
  action: string;
  target: string;
  targetId: string;
  moderator: string;
  reason: string;
  color: number;
  extra?: Array<{ name: string; value: string }>;
}

export async function logAction(client: BotClient, guildId: string, entry: ModLogEntry): Promise<void> {
  const config = getGuildConfig(guildId);
  const logChannelId = config.log_channel ?? process.env.LOG_CHANNEL_ID;
  if (!logChannelId) return;

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;

  const channel = guild.channels.cache.get(logChannelId) as TextChannel | undefined;
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(entry.color)
    .setTitle(entry.action)
    .addFields(
      { name: 'User', value: `${entry.target} (\`${entry.targetId}\`)`, inline: true },
      { name: 'Moderator', value: entry.moderator, inline: true },
      { name: 'Reason', value: entry.reason, inline: false },
      ...(entry.extra ?? []),
    )
    .setTimestamp();

  try {
    await channel.send({ embeds: [embed] });
  } catch {
    // Channel may not be accessible
  }
}
