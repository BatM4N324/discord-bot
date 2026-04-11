import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const starboard: Command = {
  data: new SlashCommandBuilder()
    .setName('starboard')
    .setDescription('Configure the starboard')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Set the starboard channel')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Starboard channel').setRequired(true),
        )
        .addIntegerOption(o =>
          o
            .setName('threshold')
            .setDescription('Number of ⭐ reactions needed (default: 3)')
            .setRequired(false)
            .setMinValue(1)
            .setMaxValue(50),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('threshold')
        .setDescription('Change the star threshold')
        .addIntegerOption(o =>
          o
            .setName('amount')
            .setDescription('Number of ⭐ needed')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(50),
        ),
    )
    .addSubcommand(sub => sub.setName('disable').setDescription('Disable the starboard'))
    .addSubcommand(sub => sub.setName('status').setDescription('Show current starboard configuration')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);

    if (sub === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      const threshold = interaction.options.getInteger('threshold') ?? config.starboard_threshold;
      updateGuildConfig(guild.id, { starboard_channel: channel.id, starboard_threshold: threshold });

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xf59e0b)
            .setTitle('Starboard Configured')
            .setDescription(`Messages with **${threshold}** ⭐ reactions will appear in <#${channel.id}>.`)
            .setTimestamp(),
        ],
      });
    }

    if (sub === 'threshold') {
      const amount = interaction.options.getInteger('amount', true);
      updateGuildConfig(guild.id, { starboard_threshold: amount });
      await interaction.reply({ content: `Starboard threshold updated to **${amount}** ⭐.` });
    }

    if (sub === 'disable') {
      updateGuildConfig(guild.id, { starboard_channel: undefined });
      await interaction.reply({ content: 'Starboard has been disabled.' });
    }

    if (sub === 'status') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xf59e0b)
            .setTitle('Starboard Status')
            .addFields(
              {
                name: 'Channel',
                value: config.starboard_channel ? `<#${config.starboard_channel}>` : 'Not configured',
                inline: true,
              },
              { name: 'Threshold', value: `${config.starboard_threshold} ⭐`, inline: true },
            )
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    }
  },
};

export default starboard;
