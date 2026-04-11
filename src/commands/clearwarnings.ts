import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { clearWarnings } from '../utils/warnings.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const clearwarnings: Command = {
  data: new SlashCommandBuilder()
    .setName('clearwarnings')
    .setDescription('Clear all warnings for a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The member to clear warnings for').setRequired(true),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);

    clearWarnings(guild.id, target.id);

    const embed = new EmbedBuilder()
      .setColor(0x22c55e)
      .setTitle('Warnings Cleared')
      .addFields(
        { name: 'User', value: `${target.tag} (\`${target.id}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'Warnings Cleared',
      target: target.tag,
      targetId: target.id,
      moderator: interaction.user.tag,
      reason: 'All warnings cleared',
      color: 0x22c55e,
    });
  },
};

export default clearwarnings;
