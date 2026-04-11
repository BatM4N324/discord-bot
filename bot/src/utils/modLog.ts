import { EmbedBuilder, TextChannel } from 'discord.js';
import type { BotClient } from '../types.js';

export interface LogActionOptions {
  action: string;
  target: string;
  targetId: string;
  moderator: string;
  reason?: string;
  color?: number;
  extra?: Array<{ name: string; value: string }>;
}

export async function logAction(
  client: BotClient,
  guildId: string,
  options: LogActionOptions,
): Promise<void> {
  const logChannelId = process.env.LOG_CHANNEL_ID;
  if (!logChannelId) return;

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;

  const channel = guild.channels.cache.get(logChannelId) as TextChannel | undefined;
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(options.color ?? 0x6366f1)
    .setTitle(options.action)
    .addFields(
      { name: 'Target', value: `${options.target} (\`${options.targetId}\`)`, inline: true },
      { name: 'Moderator', value: options.moderator, inline: true },
    )
    .setTimestamp();

  if (options.reason) {
    embed.addFields({ name: 'Reason', value: options.reason, inline: false });
  }

  if (options.extra) {
    for (const field of options.extra) {
      embed.addFields({ name: field.name, value: field.value, inline: true });
    }
  }

  try {
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Failed to send mod log:', err);
  }
}
