import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { Command } from '../types.js';

const roleCmd: Command = {
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Add or remove a role from a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Add a role to a member')
        .addUserOption(o => o.setName('user').setDescription('Target member').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('Role to add').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('remove')
        .setDescription('Remove a role from a member')
        .addUserOption(o => o.setName('user').setDescription('Target member').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('Role to remove').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('info')
        .setDescription('Show information about a role')
        .addRoleOption(o => o.setName('role').setDescription('Role to inspect').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add' || sub === 'remove') {
      const target = interaction.options.getMember('user') as GuildMember | null;
      const role = interaction.options.getRole('role', true);

      if (!target) {
        await interaction.reply({ content: 'Member not found.', ephemeral: true });
        return;
      }

      const botMember = interaction.guild!.members.me;
      if (!botMember || role.position >= botMember.roles.highest.position) {
        await interaction.reply({ content: 'I cannot manage that role (it is above my highest role).', ephemeral: true });
        return;
      }

      if (sub === 'add') {
        if (target.roles.cache.has(role.id)) {
          await interaction.reply({ content: `${target} already has the **${role.name}** role.`, ephemeral: true });
          return;
        }
        await target.roles.add(role.id, `Added by ${interaction.user.tag}`);
        await interaction.reply({ content: `Added **${role.name}** to ${target}.` });
      } else {
        if (!target.roles.cache.has(role.id)) {
          await interaction.reply({ content: `${target} does not have the **${role.name}** role.`, ephemeral: true });
          return;
        }
        await target.roles.remove(role.id, `Removed by ${interaction.user.tag}`);
        await interaction.reply({ content: `Removed **${role.name}** from ${target}.` });
      }
    }

    if (sub === 'info') {
      const { EmbedBuilder } = await import('discord.js');
      const rawRole = interaction.options.getRole('role', true);
      const role = interaction.guild!.roles.cache.get(rawRole.id);
      if (!role) {
        await interaction.reply({ content: 'Role not found in cache.', ephemeral: true });
        return;
      }
      const memberCount = interaction.guild!.members.cache.filter(m => m.roles.cache.has(role.id)).size;

      const embed = new EmbedBuilder()
        .setColor(role.color || 0x6366f1)
        .setTitle(`Role: ${role.name}`)
        .addFields(
          { name: 'ID', value: role.id, inline: true },
          { name: 'Color', value: role.hexColor, inline: true },
          { name: 'Members', value: String(memberCount), inline: true },
          { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
          { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
          { name: 'Position', value: String(role.position), inline: true },
          { name: 'Created', value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`, inline: true },
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }
  },
};

export default roleCmd;
