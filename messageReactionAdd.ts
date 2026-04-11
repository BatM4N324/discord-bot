import { MessageReaction, PartialMessageReaction, User, PartialUser, TextChannel, EmbedBuilder } from 'discord.js';
import { getGuildConfig } from '../utils/config.js';
import { getGiveaway, toggleEntry } from '../utils/giveaways.js';
import { getStarboardEntry, setStarboardEntry } from '../utils/starboard.js';

export async function handleReactionAdd(reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser): Promise<void> {
  if (user.bot) return;

  // Fetch partial data
  try {
    if (reaction.partial) await reaction.fetch();
    if (reaction.message.partial) await reaction.message.fetch();
  } catch {
    return;
  }

  const guild = reaction.message.guild;
  if (!guild) return;

  const config = getGuildConfig(guild.id);
  const message = reaction.message;

  // Giveaway entry via button reaction (legacy) — handled via buttons
  // But also check if it's a giveaway message
  if (reaction.emoji.name === '🎉') {
    const giveaway = getGiveaway(message.id);
    if (giveaway && !giveaway.ended) {
      const result = toggleEntry(message.id, user.id);
      const updatedGiveaway = getGiveaway(message.id)!;
      // Update embed entry count
      try {
        const embed = EmbedBuilder.from(message.embeds[0]);
        const fields = embed.data.fields ?? [];
        const entriesField = fields.find(f => f.name === 'Entries');
        if (entriesField) {
          entriesField.value = String(updatedGiveaway.entries.length);
        }
        await message.edit({ embeds: [embed] });
      } catch { /* ignore */ }
    }
  }

  // Starboard
  if (reaction.emoji.name === '⭐' && config.starboard_channel) {
    const threshold = config.starboard_threshold;
    const starCount = reaction.count ?? 0;

    // Don't star the bot's own starboard messages
    if (message.channelId === config.starboard_channel) return;

    // Only post when hitting the threshold
    if (starCount < threshold) return;

    const existingId = getStarboardEntry(guild.id, message.id);
    const starboardChannel = guild.channels.cache.get(config.starboard_channel) as TextChannel | undefined;
    if (!starboardChannel) return;

    const embed = new EmbedBuilder()
      .setColor(0xf59e0b)
      .setAuthor({
        name: message.author?.tag ?? 'Unknown',
        iconURL: message.author?.displayAvatarURL(),
      })
      .setDescription(message.content || null)
      .addFields({
        name: 'Original',
        value: `[Jump to message](${message.url})`,
        inline: true,
      })
      .setTimestamp(message.createdAt);

    const imageAttachment = message.attachments.find(a =>
      /\.(png|jpg|jpeg|gif|webp)$/i.test(a.name ?? ''),
    );
    if (imageAttachment) embed.setImage(imageAttachment.url);

    const content = `⭐ **${starCount}** in <#${message.channelId}>`;

    if (existingId) {
      // Update existing starboard entry
      try {
        const sbMsg = await starboardChannel.messages.fetch(existingId);
        await sbMsg.edit({ content, embeds: [embed] });
      } catch {
        // Message deleted, create new
        const newMsg = await starboardChannel.send({ content, embeds: [embed] });
        setStarboardEntry(guild.id, message.id, newMsg.id);
      }
    } else {
      const newMsg = await starboardChannel.send({ content, embeds: [embed] });
      setStarboardEntry(guild.id, message.id, newMsg.id);
    }
  }
}

export async function handleReactionRemove(reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser): Promise<void> {
  if (user.bot) return;

  try {
    if (reaction.partial) await reaction.fetch();
    if (reaction.message.partial) await reaction.message.fetch();
  } catch {
    return;
  }

  const guild = reaction.message.guild;
  if (!guild) return;

  const config = getGuildConfig(guild.id);
  const message = reaction.message;

  // Update starboard count on star removal
  if (reaction.emoji.name === '⭐' && config.starboard_channel) {
    if (message.channelId === config.starboard_channel) return;
    const existingId = getStarboardEntry(guild.id, message.id);
    if (!existingId) return;

    const starboardChannel = guild.channels.cache.get(config.starboard_channel) as TextChannel | undefined;
    if (!starboardChannel) return;

    const starCount = reaction.count ?? 0;

    if (starCount < config.starboard_threshold) {
      // Below threshold, remove from starboard
      try {
        const sbMsg = await starboardChannel.messages.fetch(existingId);
        await sbMsg.delete();
      } catch { /* already deleted */ }
      return;
    }

    try {
      const sbMsg = await starboardChannel.messages.fetch(existingId);
      const updatedContent = `⭐ **${starCount}** in <#${message.channelId}>`;
      await sbMsg.edit({ content: updatedContent });
    } catch { /* ignore */ }
  }
}
