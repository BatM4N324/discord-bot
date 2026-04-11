import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { getWarnings } from '../utils/warnings.js';

const userinfo: Command = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('View information about a user')
    .setDMPermission(false)
    .addUserOption(opt =>
      opt.setName('user').setDescription('The user to look up (defaults to yourself)').setRequired(false),
    ),

  async execute(interaction) {
    const guild = interaction.guild!;
    const target = interaction.options.getUser('user') ?? interaction.user;
    const member = guild.members.cache.get(target.id);
    const warnings = getWarnings(guild.id, target.id);

    const embed = new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle(target.tag)
      .setThumbnail(target.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'ID', value: target.id, inline: true },
        { name: 'Bot', value: target.bot ? 'Yes' : 'No', inline: true },
        { name: 'Warnings', value: String(warnings.length), inline: true },
        {
          name: 'Account Created',
          value: `<t:${Math.floor(target.createdTimestamp / 1000)}:R>`,
          inline: true,
        },
      )
      .setTimestamp();

    if (member) {
      embed.addFields(
        {
          name: 'Joined Server',
          value: member.joinedTimestamp
            ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`
            : 'Unknown',
          inline: true,
        },
        {
          name: 'Nickname',
          value: member.nickname ?? 'None',
          inline: true,
        },
        {
          name: 'Highest Role',
          value: member.roles.highest.name,
          inline: true,
        },
        {
          name: 'Timed Out',
          value: member.isCommunicationDisabled() ? 'Yes' : 'No',
          inline: true,
        },
      );
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default userinfo;
