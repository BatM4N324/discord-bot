import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, TextChannel } from 'discord.js';
import type { Command } from '../types.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const purge: Command = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete messages from this channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false)
    .addIntegerOption(opt =>
      opt
        .setName('amount')
        .setDescription('Number of messages to delete (1–100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100),
    )
    .addUserOption(opt =>
      opt.setName('user').setDescription('Only delete messages from this user').setRequired(false),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const amount = interaction.options.getInteger('amount', true);
    const filterUser = interaction.options.getUser('user');
    const channel = interaction.channel as TextChannel;

    if (!channel) {
      await interaction.reply({ content: 'Cannot purge in this channel type.', ephemeral: true });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    let messages = await channel.messages.fetch({ limit: 100 });

    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    messages = messages.filter(m => m.createdTimestamp > cutoff);

    if (filterUser) {
      messages = messages.filter(m => m.author.id === filterUser.id);
    }

    const toDelete = messages.first(amount);

    if (toDelete.length === 0) {
      await interaction.editReply('No eligible messages found to delete (messages must be less than 14 days old).');
      return;
    }

    const deleted = await channel.bulkDelete(toDelete, true);

    const embed = new EmbedBuilder()
      .setColor(0x3b82f6)
      .setTitle('Messages Purged')
      .addFields(
        { name: 'Deleted', value: String(deleted.size), inline: true },
        { name: 'Channel', value: channel.name, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
      )
      .setTimestamp();

    if (filterUser) {
      embed.addFields({ name: 'Filtered to user', value: filterUser.tag, inline: false });
    }

    await interaction.editReply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'Messages Purged',
      target: `#${channel.name}`,
      targetId: channel.id,
      moderator: interaction.user.tag,
      reason: filterUser ? `From user: ${filterUser.tag}` : 'Bulk purge',
      color: 0x3b82f6,
      extra: [{ name: 'Deleted', value: String(deleted.size) }],
    });
  },
};

export default purge;
