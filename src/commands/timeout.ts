import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import type { Command } from '../types.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const DURATIONS: Record<string, { ms: number; label: string }> = {
  '1min': { ms: 60_000, label: '1 minute' },
  '5min': { ms: 300_000, label: '5 minutes' },
  '10min': { ms: 600_000, label: '10 minutes' },
  '1hour': { ms: 3_600_000, label: '1 hour' },
  '12hours': { ms: 43_200_000, label: '12 hours' },
  '1day': { ms: 86_400_000, label: '1 day' },
  '7days': { ms: 604_800_000, label: '7 days' },
};

const timeout: Command = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout (mute) a member for a duration')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The member to timeout').setRequired(true),
    )
    .addStringOption(opt =>
      opt
        .setName('duration')
        .setDescription('How long to time out the member')
        .setRequired(true)
        .addChoices(
          { name: '1 minute', value: '1min' },
          { name: '5 minutes', value: '5min' },
          { name: '10 minutes', value: '10min' },
          { name: '1 hour', value: '1hour' },
          { name: '12 hours', value: '12hours' },
          { name: '1 day', value: '1day' },
          { name: '7 days', value: '7days' },
        ),
    )
    .addStringOption(opt =>
      opt.setName('reason').setDescription('Reason for the timeout').setRequired(false),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);
    const durationKey = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const duration = DURATIONS[durationKey];
    const member = interaction.options.getMember('user') as GuildMember | null;

    if (!member) {
      await interaction.reply({ content: 'That user is not in this server.', ephemeral: true });
      return;
    }

    if (!member.moderatable) {
      await interaction.reply({ content: 'I cannot timeout that member. They may have a higher role than me.', ephemeral: true });
      return;
    }

    if (target.id === interaction.user.id) {
      await interaction.reply({ content: 'You cannot timeout yourself.', ephemeral: true });
      return;
    }

    await member.timeout(duration.ms, reason);

    const embed = new EmbedBuilder()
      .setColor(0xeab308)
      .setTitle('Member Timed Out')
      .addFields(
        { name: 'User', value: `${target.tag} (\`${target.id}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Duration', value: duration.label, inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'Member Timed Out',
      target: target.tag,
      targetId: target.id,
      moderator: interaction.user.tag,
      reason,
      color: 0xeab308,
      extra: [{ name: 'Duration', value: duration.label }],
    });
  },
};

export default timeout;
