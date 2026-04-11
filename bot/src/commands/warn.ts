import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import type { Command } from '../types.js';
import { addWarning } from '../utils/warnings.js';
import { logAction } from '../utils/modLog.js';
import type { BotClient } from '../types.js';

const WARN_THRESHOLD = parseInt(process.env.WARN_THRESHOLD ?? '3', 10);

const warn: Command = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Issue a warning to a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The member to warn').setRequired(true),
    )
    .addStringOption(opt =>
      opt.setName('reason').setDescription('Reason for the warning').setRequired(true),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    const member = interaction.options.getMember('user') as GuildMember | null;

    if (target.bot) {
      await interaction.reply({ content: 'You cannot warn a bot.', ephemeral: true });
      return;
    }

    if (target.id === interaction.user.id) {
      await interaction.reply({ content: 'You cannot warn yourself.', ephemeral: true });
      return;
    }

    const warnings = addWarning(guild.id, target.id, reason, interaction.user.tag);
    const count = warnings.length;
    const hitThreshold = count >= WARN_THRESHOLD;

    const embed = new EmbedBuilder()
      .setColor(hitThreshold ? 0xef4444 : 0xeab308)
      .setTitle('Warning Issued')
      .addFields(
        { name: 'User', value: `${target.tag} (\`${target.id}\`)`, inline: true },
        { name: 'Moderator', value: interaction.user.tag, inline: true },
        { name: 'Warning #', value: String(count), inline: true },
        { name: 'Reason', value: reason, inline: false },
      )
      .setTimestamp();

    if (hitThreshold) {
      embed.setDescription(`**${target.tag} has reached ${count} warnings and has been auto-banned.**`);
    }

    await interaction.reply({ embeds: [embed] });

    await logAction(interaction.client as BotClient, guild.id, {
      action: 'Warning Issued',
      target: target.tag,
      targetId: target.id,
      moderator: interaction.user.tag,
      reason,
      color: 0xeab308,
      extra: [{ name: 'Warning Count', value: String(count) }],
    });

    if (hitThreshold && member?.bannable) {
      await guild.bans.create(target.id, {
        reason: `Auto-ban: reached ${count} warnings. Last: ${reason}`,
      });
      await logAction(interaction.client as BotClient, guild.id, {
        action: 'User Auto-Banned (Warning Threshold)',
        target: target.tag,
        targetId: target.id,
        moderator: interaction.client.user?.tag ?? 'Bot',
        reason: `Reached ${count} warnings`,
        color: 0xef4444,
      });
    }
  },
};

export default warn;
