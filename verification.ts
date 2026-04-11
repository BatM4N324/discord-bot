import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
  GuildMember,
} from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const verification: Command = {
  data: new SlashCommandBuilder()
    .setName('verification')
    .setDescription('Configure the verification system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Post a verification panel and configure the verified role')
        .addRoleOption(o =>
          o.setName('role').setDescription('Role to assign upon verification').setRequired(true),
        )
        .addChannelOption(o =>
          o.setName('channel').setDescription('Where to post the verification panel').setRequired(true),
        )
        .addRoleOption(o =>
          o
            .setName('unverified_role')
            .setDescription('Role to remove upon verification (optional)')
            .setRequired(false),
        )
        .addStringOption(o =>
          o
            .setName('message')
            .setDescription('Custom message on the panel (optional)')
            .setRequired(false),
        ),
    )
    .addSubcommand(sub => sub.setName('status').setDescription('Show verification configuration'))
    .addSubcommand(sub => sub.setName('disable').setDescription('Disable verification')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);

    if (sub === 'setup') {
      const role = interaction.options.getRole('role', true);
      const channel = interaction.options.getChannel('channel', true) as TextChannel;
      const unverifiedRole = interaction.options.getRole('unverified_role');
      const customMsg =
        interaction.options.getString('message') ??
        'Click the button below to verify and gain access to the server.';

      updateGuildConfig(guild.id, {
        verification_role: role.id,
        verification_channel: channel.id,
        unverified_role: unverifiedRole?.id,
      });

      const embed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setTitle(`${guild.name} Verification`)
        .setDescription(customMsg)
        .setThumbnail(guild.iconURL({ size: 256 }) ?? null)
        .setFooter({ text: 'Click the button to verify your account' })
        .setTimestamp();

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('verify_click')
          .setLabel('Verify')
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅'),
      );

      await channel.send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: `Verification panel posted in ${channel}!`, ephemeral: true });
    }

    if (sub === 'status') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x22c55e)
            .setTitle('Verification Status')
            .addFields(
              {
                name: 'Verified Role',
                value: config.verification_role ? `<@&${config.verification_role}>` : 'Not configured',
                inline: true,
              },
              {
                name: 'Channel',
                value: config.verification_channel ? `<#${config.verification_channel}>` : 'Not set',
                inline: true,
              },
              {
                name: 'Remove Role on Verify',
                value: config.unverified_role ? `<@&${config.unverified_role}>` : 'None',
                inline: true,
              },
            )
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    }

    if (sub === 'disable') {
      updateGuildConfig(guild.id, {
        verification_role: undefined,
        verification_channel: undefined,
        unverified_role: undefined,
      });
      await interaction.reply({ content: 'Verification system disabled.', ephemeral: true });
    }
  },
};

export default verification;
