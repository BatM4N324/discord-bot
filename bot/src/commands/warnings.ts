import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { getWarnings } from '../utils/warnings.js';

const warnings: Command = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('View the warnings for a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The member to check').setRequired(true),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user', true);
    const list = getWarnings(guild.id, target.id);

    const embed = new EmbedBuilder()
      .setColor(0x3b82f6)
      .setTitle(`Warnings for ${target.tag}`)
      .setThumbnail(target.displayAvatarURL())
      .setTimestamp();

    if (list.length === 0) {
      embed.setDescription('This member has no warnings.');
    } else {
      embed.setDescription(`Total warnings: **${list.length}**`);
      for (const w of list.slice(-10)) {
        const date = new Date(w.timestamp).toLocaleDateString();
        embed.addFields({
          name: `#${w.id} — ${date}`,
          value: `**Reason:** ${w.reason}\n**By:** ${w.moderator}`,
          inline: false,
        });
      }
      if (list.length > 10) {
        embed.setFooter({ text: `Showing last 10 of ${list.length} warnings` });
      }
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default warnings;
