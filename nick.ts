import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { Command } from '../types.js';

const nick: Command = {
  data: new SlashCommandBuilder()
    .setName('nick')
    .setDescription("Change or reset a member's nickname")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .setDMPermission(false)
    .addUserOption(o => o.setName('user').setDescription('Member to rename').setRequired(true))
    .addStringOption(o =>
      o
        .setName('nickname')
        .setDescription('New nickname (leave empty to reset)')
        .setRequired(false)
        .setMaxLength(32),
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('user') as GuildMember | null;
    const nickname = interaction.options.getString('nickname');

    if (!target) {
      await interaction.reply({ content: 'Member not found.', ephemeral: true });
      return;
    }

    if (!target.manageable) {
      await interaction.reply({ content: 'I cannot modify that member\'s nickname (they may outrank me).', ephemeral: true });
      return;
    }

    const old = target.displayName;
    await target.setNickname(nickname ?? null, `Changed by ${interaction.user.tag}`);

    if (nickname) {
      await interaction.reply({ content: `Changed ${target}'s nickname from **${old}** to **${nickname}**.` });
    } else {
      await interaction.reply({ content: `Reset ${target}'s nickname (was **${old}**).` });
    }
  },
};

export default nick;
