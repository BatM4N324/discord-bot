import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import type { Command } from '../types.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const ban: Command = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The user to ban').setRequired(true),
    )
    .addStringOption(opt =>
      opt.setName('reason').setDescription('Reason for the ban').setRequired(false),
    )
    .addIntegerOption(opt =>
      opt
        .setName('delete_messages')
        .setDescription('How many days of messages to delete (default: 0)')
        .setRequired(false)
        .addChoices(
          { name: 'None', value: 0 },
          { name: '1 day', value: 1 },
          { name: '7 days', value: 7 },
        ),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const deleteMessageSeconds = (interaction.options.getInteger('delete_messages') ?? 0) * 86400;
    const member = interaction.options.getMember('user') as GuildMember | null;

    if (target.id === interaction.user.id) {
      await interaction.reply({ content: 'You cannot ban yourself.', ephemeral: true });
      return;
    }

    if (member && !member.bannable) {
      await interaction.reply({ content: 'I cannot ban that member. They may have a higher role than me.', ephemeral: true });
      return;
    }

    await guild.bans.create(target.id, { reason, deleteMessageSeconds });

    const embed = new EmbedBuilder()
      .setColor(0xef4444)
      .setTitle('User Banned')
      .addFields(
        { name: 'User', value: `${target.tag} (\`${target.id}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'User Banned',
      target: target.tag,
      targetId: target.id,
      moderator: interaction.user.tag,
      reason,
      color: 0xef4444,
    });
  },
};

export default ban;
