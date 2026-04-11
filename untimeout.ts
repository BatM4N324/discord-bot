import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import type { Command } from '../types.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const untimeout: Command = {
  data: new SlashCommandBuilder()
    .setName('untimeout')
    .setDescription('Remove a timeout from a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The member to remove timeout from').setRequired(true),
    )
    .addStringOption(opt =>
      opt.setName('reason').setDescription('Reason for removing the timeout').setRequired(false),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const member = interaction.options.getMember('user') as GuildMember | null;

    if (!member) {
      await interaction.reply({ content: 'That user is not in this server.', ephemeral: true });
      return;
    }

    if (!member.isCommunicationDisabled()) {
      await interaction.reply({ content: 'That member is not currently timed out.', ephemeral: true });
      return;
    }

    await member.timeout(null, reason);

    const embed = new EmbedBuilder()
      .setColor(0x22c55e)
      .setTitle('Timeout Removed')
      .addFields(
        { name: 'User', value: `${target.tag} (\`${target.id}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'Timeout Removed',
      target: target.tag,
      targetId: target.id,
      moderator: interaction.user.tag,
      reason,
      color: 0x22c55e,
    });
  },
};

export default untimeout;
