import { Message, GuildMember, TextChannel, EmbedBuilder, ChannelType } from 'discord.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';
import { addXp } from '../utils/levels.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const spamTracker = new Map<string, number[]>();
const SPAM_LIMIT = 5;
const SPAM_WINDOW_MS = 5000;
const SPAM_TIMEOUT_MS = 60_000;

const BAD_WORDS: string[] = (process.env.BAD_WORDS ?? '')
  .split(',')
  .map(w => w.trim().toLowerCase())
  .filter(w => w.length > 0);

export async function handleMessage(message: Message, hasContent = true): Promise<void> {
  if (message.author.bot) return;

  // Handle DMs for modmail (requires MessageContent to read DM text)
  if (message.channel.type === ChannelType.DM) {
    if (hasContent) await handleModmailDM(message);
    return;
  }

  if (!message.guild) return;

  const client = message.client as BotClient;
  const guild = message.guild;
  const userId = message.author.id;
  const member = message.member as GuildMember | null;
  const config = getGuildConfig(guild.id);

  if (!member) return;

  // Modmail channel relay — only if Message Content Intent is enabled
  if (hasContent) {
    const threads = config.modmail_threads;
    const modmailUserId = Object.entries(threads).find(([, chId]) => chId === message.channelId)?.[0];
    if (modmailUserId) {
      try {
        const targetUser = await client.users.fetch(modmailUserId);
        const embed = new EmbedBuilder()
          .setColor(0x6366f1)
          .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
          .setDescription(message.content)
          .setFooter({ text: guild.name })
          .setTimestamp();
        await targetUser.send({ embeds: [embed] });
        await message.react('✅');
      } catch {
        await message.react('❌');
      }
      return;
    }
  }

  // Spam detection
  const key = `${guild.id}:${userId}`;
  const now = Date.now();
  const timestamps = (spamTracker.get(key) ?? []).filter(t => now - t < SPAM_WINDOW_MS);
  timestamps.push(now);
  spamTracker.set(key, timestamps);

  if (timestamps.length >= SPAM_LIMIT) {
    spamTracker.delete(key);
    if (member.moderatable) {
      try {
        await member.timeout(SPAM_TIMEOUT_MS, 'Auto-mod: spam detection');
        const channel = message.channel as TextChannel;
        await channel.send({
          content: `${message.author}, you have been timed out for 1 minute due to spam.`,
        });
        await logAction(client, guild.id, {
          action: 'Auto-Mod: Spam Detected',
          target: message.author.tag,
          targetId: userId,
          moderator: client.user?.tag ?? 'Bot',
          reason: 'Sending messages too quickly',
          color: 0xeab308,
        });
      } catch (err) {
        console.error('Spam timeout failed:', err);
      }
    }
    return;
  }

  // Bad word filter
  if (BAD_WORDS.length > 0 && message.content) {
    const lower = message.content.toLowerCase();
    const matched = BAD_WORDS.find(w => lower.includes(w));
    if (matched) {
      try {
        await message.delete();
        const channel = message.channel as TextChannel;
        await channel.send({
          content: `${message.author}, your message was removed for prohibited content.`,
        });
        await logAction(client, guild.id, {
          action: 'Auto-Mod: Bad Word Filtered',
          target: message.author.tag,
          targetId: userId,
          moderator: client.user?.tag ?? 'Bot',
          reason: 'Prohibited content',
          color: 0xf97316,
        });
      } catch (err) {
        console.error('Bad word filter failed:', err);
      }
      return;
    }
  }

  // XP tracking
  const newLevel = addXp(guild.id, userId, config.xp_multiplier);
  if (newLevel !== null && config.level_announce) {
    const announceChannelId = config.level_channel ?? message.channelId;
    const announceChannel = guild.channels.cache.get(announceChannelId) as TextChannel | undefined;
    if (announceChannel) {
      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setDescription(`${message.author} has leveled up to **Level ${newLevel}**! 🎉`)
        .setTimestamp();
      await announceChannel.send({ embeds: [embed] }).catch(() => null);
    }

    // Assign level roles
    const roleId = config.level_roles[String(newLevel)];
    if (roleId) {
      try {
        await member.roles.add(roleId);
      } catch { /* ignore */ }
    }
  }
}

async function handleModmailDM(message: Message): Promise<void> {
  const client = message.client as BotClient;

  // Find a guild where the bot can create modmail for this user
  for (const guild of client.guilds.cache.values()) {
    const config = getGuildConfig(guild.id);
    if (!config.modmail_category) continue;

    const existingChannelId = config.modmail_threads[message.author.id];

    if (existingChannelId) {
      // Forward to existing channel
      const channel = guild.channels.cache.get(existingChannelId) as TextChannel | undefined;
      if (channel) {
        const embed = new EmbedBuilder()
          .setColor(0x22c55e)
          .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
          .setDescription(message.content || '[No text content]')
          .setTimestamp();
        await channel.send({ embeds: [embed] });
        await message.react('✅');
        return;
      }
    }

    // Create new modmail channel
    try {
      const category = guild.channels.cache.get(config.modmail_category);
      if (!category) continue;

      const safeName = `mail-${message.author.username.toLowerCase().replace(/[^a-z0-9-]/g, '')}`.slice(0, 50);
      const newChannel = await guild.channels.create({
        name: safeName,
        parent: config.modmail_category,
        topic: `Modmail thread for ${message.author.tag} (${message.author.id})`,
      });

      const threads = { ...config.modmail_threads, [message.author.id]: newChannel.id };
      updateGuildConfig(guild.id, { modmail_threads: threads });

      const headerEmbed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle('New Modmail Thread')
        .setDescription(`Thread opened by **${message.author.tag}** (\`${message.author.id}\`)`)
        .addFields(
          { name: 'Account Created', value: `<t:${Math.floor(message.author.createdTimestamp / 1000)}:R>`, inline: true },
        )
        .setThumbnail(message.author.displayAvatarURL())
        .setFooter({ text: 'Reply by typing in this channel. Use /modmail close to close.' })
        .setTimestamp();

      await newChannel.send({ embeds: [headerEmbed] });

      const msgEmbed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
        .setDescription(message.content || '[No text content]')
        .setTimestamp();
      await newChannel.send({ embeds: [msgEmbed] });

      await message.author.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x6366f1)
            .setTitle(`Modmail — ${guild.name}`)
            .setDescription('Your message has been received. A staff member will respond shortly.')
            .setTimestamp(),
        ],
      });
      await message.react('✅');
      return;
    } catch (err) {
      console.error('Modmail channel creation failed:', err);
    }
  }
}
