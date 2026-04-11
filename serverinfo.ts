import { SlashCommandBuilder, EmbedBuilder, ChannelType, GuildVerificationLevel } from 'discord.js';
import type { Command } from '../types.js';

const VERIFICATION_LABELS: Record<GuildVerificationLevel, string> = {
  [GuildVerificationLevel.None]: 'None',
  [GuildVerificationLevel.Low]: 'Low',
  [GuildVerificationLevel.Medium]: 'Medium',
  [GuildVerificationLevel.High]: 'High',
  [GuildVerificationLevel.VeryHigh]: 'Very High',
};

const serverinfo: Command = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('View detailed information about this server')
    .setDMPermission(false),

  async execute(interaction) {
    const guild = interaction.guild!;
    await guild.fetch();

    const owner = await guild.fetchOwner().catch(() => null);
    const textChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildText).size;
    const voiceChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildVoice).size;
    const categories = guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory).size;
    const roles = guild.roles.cache.size - 1; // exclude @everyone
    const emojis = guild.emojis.cache.size;
    const boosters = guild.premiumSubscriptionCount ?? 0;

    const embed = new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 256 }) ?? null)
      .setImage(guild.bannerURL({ size: 1024 }) ?? null)
      .addFields(
        { name: 'Owner', value: owner ? owner.user.tag : 'Unknown', inline: true },
        { name: 'Server ID', value: guild.id, inline: true },
        { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        {
          name: 'Members',
          value: `${guild.memberCount.toLocaleString()} total`,
          inline: true,
        },
        {
          name: 'Channels',
          value: `💬 ${textChannels} · 🔊 ${voiceChannels} · 📁 ${categories}`,
          inline: true,
        },
        { name: 'Roles', value: String(roles), inline: true },
        { name: 'Emojis', value: String(emojis), inline: true },
        { name: 'Boosts', value: `${boosters} (Level ${guild.premiumTier})`, inline: true },
        {
          name: 'Verification',
          value: VERIFICATION_LABELS[guild.verificationLevel],
          inline: true,
        },
      )
      .setFooter({ text: `Server ID: ${guild.id}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export default serverinfo;
