import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const unban: Command = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setDMPermission(false)
    .addStringOption(opt =>
      opt.setName('user_id').setDescription('The ID of the user to unban').setRequired(true),
    )
    .addStringOption(opt =>
      opt.setName('reason').setDescription('Reason for the unban').setRequired(false),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const userId = interaction.options.getString('user_id', true).trim();
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    let ban;
    try {
      ban = await guild.bans.fetch(userId);
    } catch {
      await interaction.reply({ content: 'That user is not banned or the ID is invalid.', ephemeral: true });
      return;
    }

    await guild.bans.remove(userId, reason);

    const embed = new EmbedBuilder()
      .setColor(0x22c55e)
      .setTitle('User Unbanned')
      .addFields(
        { name: 'User', value: `${ban.user.tag} (\`${userId}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'User Unbanned',
      target: ban.user.tag,
      targetId: userId,
      moderator: interaction.user.tag,
      reason,
      color: 0x22c55e,
    });
  },
};

export default unban;
